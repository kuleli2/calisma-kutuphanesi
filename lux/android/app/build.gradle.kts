plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "app.lux.asistan"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.lux.asistan"
        minSdk = 26
        targetSdk = 35
        versionCode = (System.getenv("LUX_BUILD") ?: "1").toInt()
        versionName = "1.0." + (System.getenv("LUX_BUILD") ?: "0")
    }

    // Kişisel kullanım için sabit imza: her yeni sürüm eskisinin üstüne kurulabilsin, veriler silinmesin.
    // Uygulama mağazada yayınlanacaksa gerçek, gizli bir anahtarla değiştirilmeli.
    signingConfigs {
        create("lux") {
            storeFile = file("lux-debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("lux") }
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("lux")
        }
    }

    sourceSets {
        getByName("main") { assets.srcDirs("../../www") }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.webkit:webkit:1.12.1")
}
