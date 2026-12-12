import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Collections;

/** Assina o APK (esquema v2, Android 7.0+) com a biblioteca oficial apksig e verifica o resultado. */
public class Assinar {
    public static void main(String[] a) throws Exception {
        // uso: Assinar <entrada.apk> <saida.apk> <chave.p12> <senha> <alias>
        char[] senha = a[3].toCharArray();
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream(a[2])) { ks.load(in, senha); }
        PrivateKey k = (PrivateKey) ks.getKey(a[4], senha);
        X509Certificate c = (X509Certificate) ks.getCertificate(a[4]);
        ApkSigner.SignerConfig sc = new ApkSigner.SignerConfig.Builder("LAMINAS", k, Collections.singletonList(c)).build();
        new ApkSigner.Builder(Collections.singletonList(sc))
            .setInputApk(new File(a[0])).setOutputApk(new File(a[1]))
            .setMinSdkVersion(24).setV1SigningEnabled(false).setV2SigningEnabled(true).setCreatedBy("Laminas do Eclipse").build().sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[1])).build().verify();
        System.out.println("assinatura valida: " + r.isVerified() + " (v1=" + r.isVerifiedUsingV1Scheme() + ", v2=" + r.isVerifiedUsingV2Scheme() + ")");
        for (Object e : r.getErrors()) System.out.println("ERRO: " + e);
        for (Object w : r.getWarnings()) System.out.println("aviso: " + w);
        if (!r.isVerified()) System.exit(1);
    }
}
