plugins {
  id("com.android.application")
  id("org.jetbrains.kotlin.android")
}

val supabaseUrl = System.getenv("SUPABASE_URL") ?: ""
val supabaseAnonKey = System.getenv("SUPABASE_ANON_KEY") ?: ""

if (supabaseUrl.isBlank() || supabaseAnonKey.isBlank()) {
  throw GradleException("SUPABASE_URL og SUPABASE_ANON_KEY skal være sat")
}

android {
  namespace = "com.digjim.digitalid"
  compileSdk = 34

  defaultConfig {
    applicationId = "com.digjim.digitalid"
    minSdk = 26
    targetSdk = 34
    versionCode = 1
    versionName = "0.1.0"
    buildConfigField("String", "SUPABASE_URL", "\"$supabaseUrl\"")
    buildConfigField("String", "SUPABASE_ANON_KEY", "\"$supabaseAnonKey\"")
    buildConfigField("String", "CUSTOMER_BASE_URL", "\"https://digjim-as.github.io/nfc-system/customer/\"")
  }

  buildTypes {
    release {
      isMinifyEnabled = false
    }
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }

  kotlinOptions {
    jvmTarget = "17"
  }

  buildFeatures {
    compose = true
    buildConfig = true
  }

  composeOptions {
    kotlinCompilerExtensionVersion = "1.5.14"
  }
}

dependencies {
  implementation("androidx.core:core-ktx:1.13.1")
  implementation("androidx.activity:activity-compose:1.9.2")
  implementation("androidx.compose.ui:ui:1.6.8")
  implementation("androidx.compose.ui:ui-tooling-preview:1.6.8")
  implementation("androidx.compose.material3:material3:1.2.1")
  implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.4")
  implementation("com.squareup.okhttp3:okhttp:4.12.0")
}
