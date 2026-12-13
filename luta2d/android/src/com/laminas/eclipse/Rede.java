package com.laminas.eclipse;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.Collections;
import java.util.concurrent.LinkedBlockingQueue;

/**
 * Multiplayer local na mesma Wi-Fi (sem internet): um aparelho cria a sala (servidor TCP) e o outro
 * entra pelo IP/código. As mensagens são linhas de texto (JSON gerado pelo jogo); cada evento vira
 * uma chamada JavaScript "G.rede.nativo(tipo, dado)" entregue ao Ouvinte.
 * Não depende de classes do Android, então pode ser testada com um main() comum em Java.
 */
public class Rede {
    public interface Ouvinte { void aoReceber(String js); }

    private final Ouvinte ouvinte;
    private ServerSocket servidor;
    private Socket socket;
    private LinkedBlockingQueue<String> fila;
    private volatile int geracao = 0; // invalida threads de conexões antigas

    public Rede(Ouvinte o) { this.ouvinte = o; }

    private void evento(String tipo, String dado) {
        ouvinte.aoReceber("window.G&&G.rede&&G.rede.nativo(" + textoJs(tipo) + "," + textoJs(dado == null ? "" : dado) + ")");
    }

    /** Texto como literal JavaScript seguro (aspas simples, escapes \\uXXXX). */
    public static String textoJs(String s) {
        StringBuilder b = new StringBuilder(s.length() + 8).append('\'');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '\'' || c == '\\' || c < 32 || c > 126 || c == '<' || c == '>') b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('\'').toString();
    }

    /** IPv4 local na Wi-Fi (ou no ponto de acesso/roteador do próprio celular). */
    public static String ipLocal() {
        String melhor = "", qualquer = "";
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                String nome = n.getName().toLowerCase();
                for (InetAddress a : Collections.list(n.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || a.isLoopbackAddress()) continue;
                    String ip = a.getHostAddress();
                    if (a.isSiteLocalAddress() && (nome.startsWith("wlan") || nome.startsWith("ap") || nome.startsWith("swlan")
                            || nome.startsWith("eth") || nome.startsWith("en"))) {
                        if (melhor.isEmpty()) melhor = ip;
                    } else if (a.isSiteLocalAddress() && qualquer.isEmpty()) qualquer = ip;
                }
            }
        } catch (Exception ignorado) { /* sem rede */ }
        return !melhor.isEmpty() ? melhor : qualquer;
    }

    /** Cria a sala: escuta na porta e aceita um único jogador. */
    public synchronized boolean criarSala(final int porta) {
        fechar();
        final int g = geracao;
        try {
            servidor = new ServerSocket();
            servidor.setReuseAddress(true);
            servidor.bind(new InetSocketAddress(porta));
        } catch (Exception e) {
            evento("erro", "Não foi possível abrir a sala: " + e.getMessage());
            return false;
        }
        final ServerSocket srv = servidor;
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    Socket s = srv.accept();
                    synchronized (Rede.this) {
                        if (g != geracao) { s.close(); return; }
                        try { srv.close(); } catch (Exception ignorado) { }
                        servidor = null;
                    }
                    iniciarConexao(s, g);
                } catch (Exception e) {
                    if (g == geracao) evento("erro", "A sala foi fechada.");
                }
            }
        }, "rede-sala").start();
        evento("sala", ipLocal() + ":" + porta);
        return true;
    }

    /** Entra na sala de outro aparelho. */
    public synchronized void entrar(final String ip, final int porta) {
        fechar();
        final int g = geracao;
        new Thread(new Runnable() {
            @Override public void run() {
                Socket s = new Socket();
                try {
                    s.connect(new InetSocketAddress(ip, porta), 6000);
                    synchronized (Rede.this) { if (g != geracao) { s.close(); return; } }
                    iniciarConexao(s, g);
                } catch (Exception e) {
                    try { s.close(); } catch (Exception ignorado) { }
                    if (g == geracao) evento("erro", "Não encontrei a sala em " + ip + ". Confira o código e se os dois estão na mesma Wi-Fi.");
                }
            }
        }, "rede-entrar").start();
    }

    private void iniciarConexao(final Socket s, final int g) throws Exception {
        s.setTcpNoDelay(true);
        s.setKeepAlive(true);
        final LinkedBlockingQueue<String> f = new LinkedBlockingQueue<String>();
        synchronized (this) { socket = s; fila = f; }
        evento("conectado", s.getInetAddress().getHostAddress());
        // escritor
        new Thread(new Runnable() {
            @Override public void run() {
                try {
                    OutputStream out = s.getOutputStream();
                    while (g == geracao) {
                        String m = f.take();
                        if (m == null || g != geracao) break;
                        StringBuilder lote = new StringBuilder(m).append('\n');
                        String extra;
                        while ((extra = f.poll()) != null) lote.append(extra).append('\n'); // junta o que estiver na fila
                        out.write(lote.toString().getBytes("UTF-8"));
                        out.flush();
                    }
                } catch (Exception e) { /* o leitor avisa a desconexão */ }
            }
        }, "rede-escrita").start();
        // leitor (nesta thread)
        try {
            BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), "UTF-8"));
            String linha;
            while ((linha = in.readLine()) != null) {
                if (g != geracao) return;
                if (linha.length() > 0) evento("msg", linha);
            }
        } catch (Exception e) { /* conexão caiu */ }
        if (g == geracao) { evento("desconectado", ""); fechar(); }
    }

    /** Envia uma mensagem (uma linha) para o outro aparelho. */
    public void enviar(String msg) {
        LinkedBlockingQueue<String> f = fila;
        if (f != null && msg != null) f.offer(msg.replace('\n', ' ').replace('\r', ' '));
    }

    public synchronized void fechar() {
        geracao++;
        try { if (servidor != null) servidor.close(); } catch (Exception ignorado) { }
        try { if (socket != null) socket.close(); } catch (Exception ignorado) { }
        if (fila != null) fila.offer(""); // acorda o escritor
        servidor = null; socket = null; fila = null;
    }
}
