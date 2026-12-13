// Personagem jogável para Android (Canvas/SurfaceView)
// Coloque os PNGs em assets/personagem/ e o animacoes.json junto.
package com.exemplo.jogo

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF

class PersonagemLuta(context: Context, var x: Float, var y: Float) {
    data class Anim(val arquivo: String, val frames: Int, val fps: Int, val loop: Boolean)
    companion object {
        const val FRAME_W = 224
        const val FRAME_H = 256
        val ANIMS = mapOf(
            "idle" to Anim("idle.png", 8, 8, true),
            "despertada" to Anim("forma_despertada.png", 8, 8, true),
            "lado" to Anim("caminhar_lado.png", 8, 10, true),
            "correr" to Anim("correr.png", 6, 12, true),
            "pulo" to Anim("pulo.png", 8, 10, false),
            "combo1" to Anim("combo1_maos.png", 8, 12, false),
            "combo2" to Anim("combo2_chutes.png", 7, 12, false),
            "leque" to Anim("combo_leque.png", 8, 12, false),
            "magia" to Anim("combo3_magia.png", 8, 12, false),
            "supremo" to Anim("ataque_supremo.png", 6, 10, false),
            "transformar" to Anim("transformacao.png", 8, 10, false),
            "defesa" to Anim("defesa_esquiva.png", 7, 12, false),
            "vitoria" to Anim("vitoria.png", 8, 10, false),
            "dano" to Anim("dano_queda.png", 7, 10, false),
            "conjurar" to Anim("conjurar_magia.png", 8, 10, true),
        )
    }
    private val bitmaps = ANIMS.mapValues { (_, a) ->
        context.assets.open("personagem/${a.arquivo}").use { BitmapFactory.decodeStream(it) }
    }
    var dir = 1; var anim = "idle"; var frame = 0
    var acao: String? = null; var despertada = false
    var hp = 100; var mp = 50; var escala = 0.92f
    private var tempoMs = 0f
    private val paint = Paint().apply { isFilterBitmap = false } // pixel art nítida

    fun iniciarAcao(nome: String): Boolean {
        if (acao != null) return false
        if (nome == "supremo" && !despertada) return iniciarAcao("transformar")
        if (nome == "magia" && mp < 10) return false
        if (nome == "supremo" && mp < 30) return false
        if (nome == "magia") mp -= 10
        if (nome == "supremo") mp -= 30
        acao = nome; anim = nome; frame = 0; tempoMs = 0f
        return true
    }
    // teclas/botoes: esquerda, direita, correr, pular, defesa, combo1...
    fun atualizar(dtMs: Float, esquerda: Boolean, direita: Boolean, correr: Boolean) {
        if (acao == null) {
            val mx = (if (direita) 1 else 0) - (if (esquerda) 1 else 0)
            if (mx != 0) {
                dir = mx; x += mx * (if (correr) 5.4f else 3.3f) * dtMs / 16.7f
                anim = if (correr) "correr" else "lado"
            } else anim = if (despertada) "despertada" else "idle"
        }
        val a = ANIMS.getValue(anim)
        tempoMs += dtMs
        val dur = 1000f / a.fps
        while (tempoMs >= dur) {
            tempoMs -= dur; frame++
            if (frame >= a.frames) {
                if (a.loop) frame = 0 else {
                    if (anim == "transformar") despertada = !despertada
                    acao = null; frame = 0
                    anim = if (despertada) "despertada" else "idle"
                }
            }
        }
        mp = minOf(100, mp + (dtMs / 16.7f * 0.04f).toInt())
    }
    fun desenhar(canvas: Canvas) {
        val bmp = bitmaps.getValue(anim)
        val w = FRAME_W * escala; val h = FRAME_H * escala
        var puloY = 0f
        if (anim == "pulo") {
            val p = frame / maxOf(1, ANIMS.getValue("pulo").frames - 1).toFloat()
            puloY = -kotlin.math.sin(p * Math.PI).toFloat() * 115f
        }
        val src = Rect(frame * FRAME_W, 0, (frame + 1) * FRAME_W, FRAME_H)
        canvas.save()
        canvas.translate(x, y + puloY); canvas.scale(dir.toFloat(), 1f)
        canvas.drawBitmap(bmp, src, RectF(-w / 2, -h + 10, w / 2, 10f), paint)
        canvas.restore()
    }
}
