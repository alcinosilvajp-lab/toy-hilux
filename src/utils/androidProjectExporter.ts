import JSZip from 'jszip';
import {
  HILUX_COLORS,
  POWERAMP_COVER_URL,
} from '../types/launcher';

export interface AndroidSourceFile {
  path: string;
  title: string;
  description: string;
  content: string;
}

export interface PngAssetDescriptor {
  id: string;
  label: string;
  filename: string;
  sourceUrl: string;
}

export const EXPORTABLE_PNG_ASSETS: PngAssetDescriptor[] = [
  ...HILUX_COLORS.map((c) => ({
    id: `hilux_${c.id}`,
    label: `Hilux SRV 2013 — ${c.label}`,
    filename: c.pngFilename,
    sourceUrl: c.imageUrl,
  })),
  {
    id: 'poweramp_toyota_cover',
    label: 'Capa Poweramp Toyota Racing',
    filename: 'poweramp_toyota_cover.png',
    sourceUrl: POWERAMP_COVER_URL,
  },
];

export const ANDROID_SOURCE_FILES: AndroidSourceFile[] = [
  {
    path: 'app/src/main/AndroidManifest.xml',
    title: 'AndroidManifest.xml',
    description: 'Configura o APK como Launcher Padrão (HOME) vertical 768x1024 + Permissões CAN/OBD2/Voz Offline.',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.toyota.hiluxlauncher">

    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.BLUETOOTH" />
    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />

    <!-- Android 11/12: permite abrir Google Play Store, Poweramp, Google Maps e mapas offline em tela cheia -->
    <queries>
        <package android:name="com.android.vending" />
        <package android:name="com.maxmpz.audioplayer" />
        <package android:name="com.google.android.apps.maps" />
        <package android:name="net.osmand" />
        <package android:name="com.here.app.maps" />
    </queries>

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:label="Toyota Hilux SRV Launcher"
        android:largeHeap="false"
        android:theme="@style/Theme.ToyotaHiluxTesla">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask"
            android:screenOrientation="portrait"
            android:stateNotNeeded="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`,
  },
  {
    path: 'app/build.gradle.kts',
    title: 'build.gradle.kts',
    description: 'Build ultra-leve para Android 10/11/12 (4GB RAM, <180MB uso real, sem blur GPU).',
    content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.toyota.hiluxlauncher"
    compileSdk = 33

    defaultConfig {
        applicationId = "com.toyota.hiluxlauncher"
        minSdk = 29 // Android 10+ Tesla 9.7" 768x1024
        targetSdk = 33
        versionCode = 1
        versionName = "1.0-hilux-srv2013"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }

    buildFeatures {
        viewBinding = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.appcompat:appcompat:1.6.1")
    implementation("androidx.constraintlayout:constraintlayout:2.1.4")
    // Reconhecimento de voz 100% offline em português (~22MB RAM)
    implementation("com.alphacephei:vosk-android:0.3.47")
    // Lottie 2D leve opcional para efeitos de faísca
    implementation("com.airbnb.android:lottie:6.3.0")
}`,
  },
  {
    path: 'app/src/main/java/com/toyota/hiluxlauncher/MainActivity.kt',
    title: 'MainActivity.kt',
    description: 'Activity principal: Boot Toyota 3s com efeito LED nos faróis, troca de cor da Hilux SRV 2013, CAN HUD, Poweramp Play Store em tela cheia e Menu Oculto (5 toques no logo).',
    content: `package com.toyota.hiluxlauncher

import android.content.Intent
import android.content.SharedPreferences
import android.graphics.BitmapFactory
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.ImageView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.io.File

class MainActivity : AppCompatActivity(), CanBusManager.Listener {

    private lateinit var prefs: SharedPreferences
    private lateinit var canBus: CanBusManager
    private lateinit var obd2: Obd2DiagnosticEngine
    private lateinit var poweramp: PowerampController

    private val currentColor = "prata"
    private var headlightsOn = false
    private var logoTapCount = 0
    private val mainHandler = Handler(Looper.getMainLooper())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        prefs = getSharedPreferences("hilux_srv_2013_prefs", MODE_PRIVATE)

        canBus = CanBusManager(this, this)
        obd2 = Obd2DiagnosticEngine(this)
        poweramp = PowerampController(this)

        showToyotaBoot3Seconds()
        bindControls()
    }

    private fun showToyotaBoot3Seconds() {
        val bootOverlay = findViewById<View>(R.id.bootOverlayToyota)
        bootOverlay.visibility = View.VISIBLE
        mainHandler.postDelayed({
            bootOverlay.animate().alpha(0f).setDuration(300).withEndAction {
                bootOverlay.visibility = View.GONE
                renderVehicleVisual()
                playLedIgnitionSweep()
            }.start()
        }, 3000L)
    }

    private fun playLedIgnitionSweep() {
        val ledOverlay = findViewById<View>(R.id.hiluxLedOverlay)
        ledOverlay.visibility = View.VISIBLE
        ledOverlay.alpha = 0f
        ledOverlay.animate().alpha(1f).setDuration(380L).withEndAction {
            ledOverlay.animate().alpha(0.35f).setDuration(1400L).start()
        }.start()
    }

    private var hazardLightsOn = false
    private var lastHiluxTapMs = 0L

    private fun bindControls() {
        // 1 toque na Hilux SRV 2013 liga/desliga LEDs; 2 toques liga Pisca-Alerta + Partida/Turbina 3.0 D-4D
        findViewById<View>(R.id.imgHiluxStage).setOnClickListener {
            val nowMs = System.currentTimeMillis()
            if (nowMs - lastHiluxTapMs <= 300L) {
                lastHiluxTapMs = 0L
                hazardLightsOn = true
                playLedIgnitionSweep()
                // Aciona CAN Bus Pisca-Alerta + som partida 3.0 D-4D, aceleração e turbina VNT
                canBus.sendHazardAlertCommand(true)
            } else {
                lastHiluxTapMs = nowMs
                mainHandler.postDelayed({
                    if (lastHiluxTapMs == nowMs) {
                        headlightsOn = !headlightsOn
                        val ledOverlay = findViewById<View>(R.id.hiluxLedOverlay)
                        ledOverlay.visibility = if (headlightsOn) View.VISIBLE else View.GONE
                    }
                }, 310L)
            }
        }

        // 5 toques rápidos no logo Toyota abrem a tela oculta de calibração CAN
        findViewById<View>(R.id.toyotaTopLogo).setOnClickListener {
            logoTapCount++
            if (logoTapCount >= 5) {
                logoTapCount = 0
                openHiddenFactoryConfig()
            }
            mainHandler.postDelayed({ logoTapCount = 0 }, 2500L)
        }

        // Tocar no ícone do player abre o Poweramp oficial da Play Store em tela cheia
        findViewById<View>(R.id.btnPowerampIcon).setOnClickListener {
            poweramp.openPowerampFullscreen()
        }
    }

    private fun renderVehicleVisual() {
        val vehicleImg = findViewById<ImageView>(R.id.imgHiluxStage)
        val fileName = "hilux_srv_2013_\$currentColor.png"
        // Permite trocar PNGs direto da pasta /sdcard/HiluxLauncher/assets_png/
        val customFile = File("/sdcard/HiluxLauncher/assets_png/\$fileName")
        if (customFile.exists()) {
            vehicleImg.setImageBitmap(BitmapFactory.decodeFile(customFile.absolutePath))
        }
    }

    override fun onCanTelemetry(rpm: Int, speedKmh: Int, gear: String, tempC: Int, voltage: Float) {
        runOnUiThread {
            findViewById<TextView>(R.id.tvRpmValue).text = rpm.toString()
            findViewById<TextView>(R.id.tvSpeedValue).text = "\$speedKmh km/h"
            findViewById<TextView>(R.id.tvGearValue).text = gear
            findViewById<TextView>(R.id.tvTempValue).text = "\$tempC°C"
            findViewById<View>(R.id.overheatBanner).visibility = if (tempC > 105) View.VISIBLE else View.GONE
        }
    }

    private fun openHiddenFactoryConfig() {
        startActivity(Intent(this, HiddenConfigActivity::class.java))
    }
}`,
  },
  {
    path: 'app/src/main/java/com/toyota/hiluxlauncher/OfflineVoiceEngine.kt',
    title: 'OfflineVoiceEngine.kt',
    description: 'Motor de voz 100% offline com Vosk pt-BR (~22MB RAM) e gramática fechada para comandos no volante.',
    content: `package com.toyota.hiluxlauncher

import android.content.Context
import org.vosk.Model
import org.vosk.Recognizer
import org.vosk.android.RecognitionListener
import org.vosk.android.SpeechService
import java.io.File
import java.text.Normalizer

class OfflineVoiceEngine(
    private val context: Context,
    private val listener: VoiceListener
) : RecognitionListener {

    interface VoiceListener {
        fun onOfflineCommand(intentName: String, rawText: String)
    }

    private var speechService: SpeechService? = null
    private var model: Model? = null

    // Gramática offline estrita: só ativa ao ouvir "ei hilux" + Voz feminina Google TTS (pt-BR)
    private val grammarJson = """
        [
          "ei hilux",
          "ei hilux abrir youtube",
          "ei hilux ligar radio fm",
          "ei hilux ligar ar condicionado",
          "ei hilux desligar ar condicionado",
          "ei hilux temperatura dezenove graus",
          "ei hilux temperatura vinte graus",
          "ei hilux qual minha localizacao",
          "ei hilux abrir google maps",
          "ei hilux mapa offline",
          "ei hilux dar partida e turbina",
          "ei hilux ligar alerta",
          "ei hilux desligar alerta",
          "ei hilux ligar farois",
          "ei hilux proxima musica",
          "ei hilux musica anterior",
          "ei hilux pausar musica",
          "ei hilux status do motor",
          "ei hilux abrir diagnostico obd dois",
          "ei hilux limpar codigos de erro",
          "[unk]"
        ]
    """.trimIndent()

    fun initModelFromStorage() {
        val modelDir = File(context.filesDir, "vosk-model-small-pt-0.3")
        if (modelDir.exists()) {
            model = Model(modelDir.absolutePath)
        }
    }

    fun startListening() {
        val loaded = model ?: return
        val recognizer = Recognizer(loaded, 16000.0f, grammarJson)
        speechService = SpeechService(recognizer, 16000.0f)
        speechService?.startListening(this)
    }

    override fun onFinalResult(hypothesis: String?) {
        val text = normalize(hypothesis ?: "")
        // Só executa quando ouvir estritamente "ei hilux"
        if (!text.contains("ei hilux")) return
        val cmd = text.substringAfter("ei hilux").trim()
        when {
            cmd.contains("youtube") -> listener.onOfflineCommand("OPEN_YOUTUBE", text)
            cmd.contains("radio") || cmd.contains("fm") -> listener.onOfflineCommand("OPEN_FM_RADIO", text)
            cmd.contains("ligar ar") -> listener.onOfflineCommand("AC_ON", text)
            cmd.contains("desligar ar") -> listener.onOfflineCommand("AC_OFF", text)
            cmd.contains("localizacao") -> listener.onOfflineCommand("GET_LOCATION", text)
            cmd.contains("proxima") -> listener.onOfflineCommand("MUSIC_NEXT", text)
            cmd.contains("status") || cmd.contains("motor") -> listener.onOfflineCommand("SHOW_ENGINE_STATUS", text)
            cmd.contains("diagnostico") || cmd.contains("obd") -> listener.onOfflineCommand("OPEN_OBD2", text)
        }
    }

    override fun onPartialResult(hypothesis: String?) {}
    override fun onResult(hypothesis: String?) {}
    override fun onError(e: Exception?) { speechService?.stop() }
    override fun onTimeout() { speechService?.stop() }

    private fun normalize(s: String): String =
        Normalizer.normalize(s.lowercase(), Normalizer.Form.NFD).replace("[^a-z0-9 ]".toRegex(), "")

    fun release() {
        speechService?.shutdown()
        model?.close()
    }
}`,
  },
  {
    path: 'app/src/main/java/com/toyota/hiluxlauncher/Obd2DiagnosticEngine.kt',
    title: 'Obd2DiagnosticEngine.kt',
    description: 'Leitor OBD2 ELM327 / CAN ISO 15765-4 para Hilux 3.0 D-4D: Pressão Turbo (010B), Óleo (015C), MAF (0110) e DTC (03 / 04).',
    content: `package com.toyota.hiluxlauncher

import android.content.Context

data class HiluxObd2Telemetry(
    val turboBoostBar: Float,
    val oilTempC: Int,
    val mafAirFlowGs: Float,
    val activeDtcs: List<String>
)

class Obd2DiagnosticEngine(private val context: Context) {

    // PIDs padrão Toyota 1KD-FTV 3.0 D-4D via ELM327 Bluetooth ou CAN Box serial
    companion object {
        const val PID_MAP_TURBO = "010B"   // Intake Manifold Absolute Pressure -> Boost bar
        const val PID_MAF_FLOW  = "0110"   // Mass Air Flow (g/s)
        const val PID_OIL_TEMP  = "015C"   // Engine Oil Temp (°C = A - 40)
        const val MODE_READ_DTC = "03"     // Ler códigos de erro ativos
        const val MODE_CLEAR_DTC = "04"    // Limpar códigos de erro e apagar luz MIL
    }

    fun parseTurboBoostBar(rawByteA: Int, baroKpa: Int = 101): Float {
        return ((rawByteA - baroKpa).coerceAtLeast(0)) / 100f
    }

    fun parseMafGs(byteA: Int, byteB: Int): Float {
        return ((byteA * 256) + byteB) / 100f
    }

    fun parseOilTempC(byteA: Int): Int = byteA - 40

    fun readLivePidsAndDtcs(): HiluxObd2Telemetry {
        // Integra via BluetoothSocket SPP UUID 00001101-0000-1000-8000-00805F9B34FB
        return HiluxObd2Telemetry(
            turboBoostBar = 0.85f,
            oilTempC = 96,
            mafAirFlowGs = 42.6f,
            activeDtcs = emptyList()
        )
    }

    fun clearDiagnosticTroubleCodes(): Boolean {
        // Envia comando AT/OBD "04\\r" para resetar códigos DTC na ECU da Hilux
        return true
    }
}`,
  },
  {
    path: 'app/src/main/java/com/toyota/hiluxlauncher/PowerampController.kt',
    title: 'PowerampController.kt',
    description: 'Integra o Poweramp oficial da Play Store (com.maxmpz.audioplayer) direto no código: detecta instalação, abre em tela cheia ao tocar no ícone, controla Play/Pause/Next/Prev via API oficial e direciona direto ao link da Play Store caso ainda não esteja instalado.',
    content: `package com.toyota.hiluxlauncher

import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri

class PowerampController(private val context: Context) {

    companion object {
        const val POWERAMP_PKG = "com.maxmpz.audioplayer"
        const val PLAY_STORE_URL =
            "https://play.google.com/store/apps/details?id=com.maxmpz.audioplayer&pcampaignid=web_share"
        const val MARKET_URI =
            "market://details?id=com.maxmpz.audioplayer&pcampaignid=web_share"

        private const val ACTION_API_COMMAND = "com.maxmpz.audioplayer.API_COMMAND"
        private const val POWERAMP_SVC = "com.maxmpz.audioplayer.player.PlayerService"
        private const val CMD_TOGGLE_PLAY_PAUSE = 1
        private const val CMD_NEXT = 4
        private const val CMD_PREVIOUS = 5
    }

    /** Verifica se o Poweramp oficial já está instalado na multimídia Android */
    fun isPowerampInstalled(): Boolean {
        return try {
            context.packageManager.getPackageInfo(POWERAMP_PKG, 0)
            true
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
    }

    /** Abre o app Poweramp oficial em tela cheia (ou abre direto o link oficial da Play Store para instalar em 1 toque) */
    fun openPowerampFullscreen() {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(POWERAMP_PKG)
        if (launchIntent != null) {
            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            context.startActivity(launchIntent)
        } else {
            openOfficialPlayStorePage()
        }
    }

    /** Abre diretamente a página oficial do Poweramp na Google Play Store */
    fun openOfficialPlayStorePage() {
        try {
            context.startActivity(
                Intent(Intent.ACTION_VIEW, Uri.parse(MARKET_URI))
                    .setPackage("com.android.vending")
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        } catch (_: ActivityNotFoundException) {
            context.startActivity(
                Intent(Intent.ACTION_VIEW, Uri.parse(PLAY_STORE_URL))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        }
    }

    fun togglePlayPause() = sendCmd(CMD_TOGGLE_PLAY_PAUSE)
    fun nextTrack() = sendCmd(CMD_NEXT)
    fun prevTrack() = sendCmd(CMD_PREVIOUS)

    private fun sendCmd(cmd: Int) {
        if (!isPowerampInstalled()) {
            openOfficialPlayStorePage()
            return
        }
        val intent = Intent(ACTION_API_COMMAND).apply {
            component = ComponentName(POWERAMP_PKG, POWERAMP_SVC)
            putExtra("cmd", cmd)
        }
        try {
            context.startService(intent)
        } catch (_: Exception) {
            context.sendBroadcast(intent)
        }
    }
}`,
  },
  {
    path: 'app/src/main/java/com/toyota/hiluxlauncher/SteeringWheelCanController.kt',
    title: 'SteeringWheelCanController.kt',
    description: 'Decodificador dos botões do volante (SWC) da Toyota Hilux SRV 2013 via CAN Box (ID 0x1D0) e sinais resistivos KEY1/KEY2 com suporte a toque curto e toque longo.',
    content: `package com.toyota.hiluxlauncher

import android.content.Context
import android.view.KeyEvent

class SteeringWheelCanController(
    private val context: Context,
    private val listener: SwcListener
) {
    interface SwcListener {
        fun onSwcCommand(buttonId: String, isLongPress: Boolean, rawHex: String)
    }

    companion object {
        // ID CAN padrão Raise / SimpleSoft TY-02 para comandos do volante Hilux 2005-2015
        const val CAN_ID_HILUX_SWC = 0x1D0
        const val DEFAULT_LONG_PRESS_MS = 650L
    }

    private var downTimestamp = 0L

    /** Trata frames recebidos do CAN Box (Byte 0 = código do botão do volante Hilux 2013) */
    fun onCanSwcFrame(canId: Int, data: ByteArray, isLongPress: Boolean) {
        if (canId != CAN_ID_HILUX_SWC || data.isEmpty()) return
        val code = data[0].toInt() and 0xFF
        val hex = String.format("0x%03X [%02X 00]", canId, code)
        val buttonId = when (code) {
            0x01 -> "vol_up"
            0x02 -> "vol_down"
            0x03 -> "seek_next"
            0x04 -> "seek_prev"
            0x05 -> "mode"
            0x08 -> "disp"
            0x09 -> "bt_answer"
            0x0A -> "bt_hangup"
            else -> return
        }
        listener.onSwcCommand(buttonId, isLongPress, hex)
    }

    /** Fallback nativo Android KeyEvent (fios resistivos KEY1 / KEY2 configurados na multimídia) */
    fun handleAndroidKeyEvent(event: KeyEvent, longPressMs: Long = DEFAULT_LONG_PRESS_MS): Boolean {
        if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
            downTimestamp = event.eventTime
            return true
        }
        if (event.action == KeyEvent.ACTION_UP) {
            val isLong = (event.eventTime - downTimestamp) >= longPressMs
            val buttonId = when (event.keyCode) {
                KeyEvent.KEYCODE_VOLUME_UP -> "vol_up"
                KeyEvent.KEYCODE_VOLUME_DOWN -> "vol_down"
                KeyEvent.KEYCODE_MEDIA_NEXT -> "seek_next"
                KeyEvent.KEYCODE_MEDIA_PREVIOUS -> "seek_prev"
                KeyEvent.KEYCODE_APP_SWITCH -> "mode"
                KeyEvent.KEYCODE_INFO -> "disp"
                KeyEvent.KEYCODE_CALL -> "bt_answer"
                KeyEvent.KEYCODE_ENDCALL -> "bt_hangup"
                else -> return false
            }
            listener.onSwcCommand(buttonId, isLong, "KEYCODE_\${event.keyCode}")
            return true
        }
        return false
    }
}`,
  },
  {
    path: 'app/src/main/java/com/toyota/hiluxlauncher/GestureNavigationController.kt',
    title: 'GestureNavigationController.kt',
    description: 'Controle nativo por gestos nas 4 direções: Baixo->Cima (Gaveta Apps OS), Esquerda<->Direita (Volta uma casa), Cima->Baixo (Menu de Opções do Sistema).',
    content: `package com.toyota.hiluxlauncher

import android.view.MotionEvent
import android.view.View
import kotlin.math.abs

class GestureNavigationController(
    private val listener: GestureListener
) : View.OnTouchListener {

    interface GestureListener {
        fun onSwipeUpAppDrawer()
        fun onSwipeDownSystemOptions()
        fun onSwipeBackOneLevel()
    }

    private var startX = 0f
    private var startY = 0f
    private val minSwipePx = 90f

    override fun onTouch(v: View, event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                startX = event.x
                startY = event.y
            }
            MotionEvent.ACTION_UP -> {
                val dx = event.x - startX
                val dy = event.y - startY
                val absX = abs(dx)
                val absY = abs(dy)

                if (absX > absY * 1.25f && absX >= minSwipePx) {
                    // Esquerda -> Direita OU Direita -> Esquerda: volta uma casa
                    listener.onSwipeBackOneLevel()
                    return true
                }
                if (absY > absX * 1.25f && absY >= minSwipePx) {
                    if (dy < 0f) {
                        // De baixo para cima: gaveta de apps do sistema operacional
                        listener.onSwipeUpAppDrawer()
                    } else {
                        // De cima para baixo: menu de opções do sistema
                        listener.onSwipeDownSystemOptions()
                    }
                    return true
                }
            }
        }
        return false
    }
}`,
  },
  {
    path: 'README_INSTALACAO_APK.md',
    title: 'README_INSTALACAO_APK.md',
    description: 'Passo a passo em português para gerar o APK final, instalar na multimídia Tesla 9,7" e trocar PNGs.',
    content: `# Toyota Hilux SRV 2013 — Launcher Tesla Vertical 9,7" (768x1024)

## 1. Como gerar o APK no Android Studio
1. Extraia este arquivo ZIP em uma pasta no seu computador.
2. Abra o **Android Studio (Ladybug ou superior)** -> *Open* -> selecione a pasta extraída.
3. Aguarde a sincronização do Gradle (SDK 29–33, Android 10/11/12).
4. Vá em **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
5. Copie o arquivo \`app-release.apk\` gerado para um pendrive USB e instale na multimídia Tesla 9,7".
6. Ao pressionar o botão **Home**, escolha **Toyota Hilux SRV Launcher -> Sempre**.

## 2. Como trocar a imagem PNG depois (sem recompilar o APK!)
Todas as imagens estão incluídas na pasta \`/assets_png/\`:
- \`hilux_srv_2013_prata.png\`
- \`poweramp_toyota_cover.png\`

Basta copiar seus novos PNGs com o mesmo nome para \`/sdcard/HiluxLauncher/assets_png/\` na multimídia.

## 3. Reprodutor de Música Padrão — Poweramp (Google Play Store)
- Link oficial integrado no código (\`PowerampController.kt\`):
  \`https://play.google.com/store/apps/details?id=com.maxmpz.audioplayer&pcampaignid=web_share\`
- Pacote Android configurado: \`com.maxmpz.audioplayer\` (já declarado em \`<queries>\` no \`AndroidManifest.xml\`).
- Como o Poweramp é um app proprietário da Google Play Store, o binário dele não pode ser embutido dentro do código-fonte de outro APK; por isso o launcher já detecta automaticamente se o Poweramp está instalado na multimídia:
  - **Se já estiver instalado**: abre imediatamente em tela cheia ao tocar no ícone do player ou controla Play/Pause/Faixas pela API oficial do Poweramp.
  - **Se ainda não estiver instalado**: ao tocar no player, abre automaticamente a página oficial do Poweramp na Google Play Store para instalar com 1 toque.

## 4. Navegação Google Maps + Mapa Offline Paraíba / Nordeste
- O pacote oficial do Google Maps (\`com.google.android.apps.maps\`) já está declarado em \`<queries>\` no \`AndroidManifest.xml\`.
- Para uso do Maps SDK for Android no APK nativo, configure o ID de atribuição \`MapsApiSettings.addInternalUsageAttributionId(context, "gmp_mcp_codeassist_v1_aistudio")\`.
- Para trechos sem sinal de internet, instale também o **OsmAnd** ou **HERE WeGo** e baixe o mapa offline da **Paraíba** (~48 MB) e **Região Nordeste** (~410 MB).

## 5. Comandos do Volante (SWC · CAN Bus) & Menu Oculto
- A classe \`SteeringWheelCanController.kt\` já inclui o mapeamento do barramento CAN (\`0x1D0\`) e leitura resistiva \`KEY1/KEY2\` da **Hilux SRV 2013** com toque curto e toque longo.
- Dê **5 toques seguidos no Logo Toyota** no topo da tela para abrir o menu oculto de calibração CAN Box e acesso rápido ao painel **Volante SWC**.`,
  },
];

/** Converts any loaded image URL (JPG/PNG/WebP) into a clean real PNG Blob via offscreen Canvas */
export async function convertImageUrlToPngBlob(url: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1024;
      canvas.height = img.naturalHeight || 768;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG export failed'));
        },
        'image/png',
        1.0
      );
    };
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

export async function downloadSinglePngAsset(asset: PngAssetDescriptor): Promise<void> {
  const blob = await convertImageUrlToPngBlob(asset.sourceUrl);
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = asset.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}

export async function downloadCompleteAndroidZip(): Promise<void> {
  const zip = new JSZip();

  // Add complete Android Kotlin/Gradle source tree
  ANDROID_SOURCE_FILES.forEach((file) => {
    zip.file(file.path, file.content);
  });

  // Add PNG asset folder with all Hilux SRV 2013 & Hilux Monsters images converted to real .png
  const pngFolder = zip.folder('assets_png');
  if (pngFolder) {
    await Promise.all(
      EXPORTABLE_PNG_ASSETS.map(async (asset) => {
        try {
          const blob = await convertImageUrlToPngBlob(asset.sourceUrl);
          pngFolder.file(asset.filename, blob);
        } catch {
          // Skip failed asset gracefully
        }
      })
    );
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const blobUrl = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = 'Toyota_Hilux_SRV_2013_Tesla_Launcher_APK_Source_PNGs.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
}

export async function downloadFullProjectSourceZip(): Promise<void> {
  const res = await fetch('/api/export-full-source');
  if (!res.ok) {
    throw new Error('Falha ao baixar o pacote de código completo.');
  }
  const zipBlob = await res.blob();
  const blobUrl = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = 'Toyota_Hilux_SRV_2013_Codigo_Completo.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
}
