# IoT DEVICE MAPPING & MANAGEMENT SYSTEM
## Product Design & Technical Specification

**Version:** 1.0  
**Platform:** Web Application  
**Project Type:** IoT Device Management & Geographic Mapping  
**Development Approach:** Modular, Scalable, Responsive

---

# 1. PROJECT OVERVIEW

## 1.1 Deskripsi Umum

IoT Device Mapping & Management System merupakan aplikasi berbasis web yang digunakan untuk mengelola, memantau, dan memvisualisasikan lokasi seluruh perangkat Internet of Things (IoT) dalam satu platform terpusat.

Aplikasi ini memungkinkan pengguna menambahkan perangkat IoT secara manual dengan memasukkan identitas perangkat, nama perangkat, koordinat geografis, serta konfigurasi MQTT Topic yang digunakan untuk menerima data dari perangkat.

Seluruh perangkat yang telah didaftarkan akan ditampilkan pada peta interaktif. Setiap perangkat memiliki marker berdasarkan koordinat lokasinya.

Ketika marker dipilih, aplikasi akan menampilkan popup berisi informasi umum perangkat, seperti nama, ID perangkat, kategori, lokasi, status koneksi, dan informasi MQTT.

Aplikasi juga menyediakan fitur pengelolaan perangkat untuk menambahkan, mengubah, melihat, dan menghapus perangkat.

## 1.2 Tujuan Sistem

1. Mengumpulkan seluruh informasi perangkat IoT dalam satu platform.
2. Memvisualisasikan persebaran perangkat berdasarkan lokasi geografis.
3. Memudahkan pengelolaan perangkat tanpa harus mengubah source code.
4. Mengidentifikasi setiap perangkat menggunakan Device ID yang unik.
5. Memudahkan pengguna memantau status perangkat.
6. Mengintegrasikan data perangkat melalui MQTT.
7. Menyediakan informasi perangkat secara cepat melalui popup pada peta.

## 1.3 Konsep Utama

Aplikasi menggunakan pendekatan Map-Centric Dashboard.

Peta merupakan komponen utama aplikasi, sedangkan informasi perangkat ditampilkan melalui marker, popup, dan panel detail.

Pengguna tidak harus membuka halaman perangkat satu per satu untuk mengetahui persebaran perangkat.

---

# 2. SYSTEM FEATURES

## 2.1 Dashboard Utama

Dashboard merupakan halaman utama yang menampilkan ringkasan seluruh perangkat IoT.

Informasi yang ditampilkan:

- Total Devices: jumlah seluruh perangkat terdaftar.
- Online Devices: perangkat yang sedang aktif.
- Offline Devices: perangkat yang tidak mengirimkan data dalam periode tertentu.
- Unknown Devices: perangkat yang belum memiliki informasi status koneksi.
- Device Categories: jumlah perangkat berdasarkan kategori.
- Last Updated: waktu pembaruan data terakhir.

Dashboard juga menampilkan peta interaktif sebagai elemen utama.

## 2.2 Interactive Map

Peta menjadi pusat visualisasi seluruh perangkat.

Fitur peta:

- Menampilkan semua perangkat yang telah didaftarkan.
- Menampilkan marker pada koordinat perangkat.
- Marker memiliki warna berdasarkan status perangkat.
- Marker dapat diklik untuk menampilkan popup.
- Peta dapat diperbesar dan diperkecil.
- Mendukung drag dan zoom.
- Menyediakan pencarian lokasi.
- Memiliki fitur pencarian perangkat.
- Memiliki filter kategori perangkat.
- Memiliki filter status perangkat.
- Memiliki tombol untuk kembali ke seluruh marker.
- Memiliki tombol untuk menentukan tampilan peta.

Setiap perangkat harus memiliki satu marker berdasarkan latitude dan longitude yang tersimpan pada database.

### Marker Status

| Status | Warna | Keterangan |
|---|---|---|
| Online | Hijau | Perangkat aktif |
| Offline | Merah | Tidak ada data dalam batas waktu yang ditentukan |
| Warning | Kuning | Perangkat aktif tetapi terdapat peringatan |
| Unknown | Abu-abu | Status belum diketahui |

Warna marker harus konsisten di seluruh aplikasi.

## 2.3 Device Popup

Ketika pengguna mengklik marker, tampilkan popup yang berisi informasi singkat perangkat.

Informasi popup:

- Device Name
- Device ID
- Device Category
- Device Location
- Connection Status
- MQTT Topic
- Last Seen
- Last Data Received

Popup juga menyediakan tombol:

- View Details
- Edit Device
- Close

Popup harus memiliki tampilan sederhana, informatif, dan tidak menutupi seluruh area peta.

## 2.4 Device Management

Pengguna dapat mengelola perangkat melalui halaman khusus.

Fitur:

- Add Device
- View Device
- Edit Device
- Delete Device
- Search Device
- Filter Device
- Sort Device
- View Device Location

Semua perubahan perangkat harus tersimpan ke database dan langsung diperbarui pada peta tanpa perlu mengubah kode aplikasi.

## 2.5 Device Detail

Halaman detail menampilkan informasi perangkat secara lebih lengkap.

Bagian informasi:

**General Information**
- Device Name
- Device ID
- Description
- Category
- Manufacturer (opsional)
- Installation Date
- Location

**Geographic Information**
- Latitude
- Longitude
- Address (opsional)
- Map Preview

**MQTT Configuration**
- MQTT Broker
- MQTT Topic
- Subscribe Topic
- Payload Format
- Last Received Data

**Device Status**
- Connection Status
- Last Seen
- Last Data Received
- Device Health (jika tersedia)

**Activity Information**
- Created At
- Updated At
- Last Configuration Change

---

# 3. ADD DEVICE SYSTEM

## 3.1 Add Device Workflow

Penambahan perangkat dilakukan secara manual melalui tombol Add Device.

Alur penambahan:

1. Pengguna membuka halaman Dashboard atau Device Management.
2. Pengguna menekan tombol Add Device.
3. Sistem menampilkan formulir penambahan perangkat.
4. Pengguna mengisi identitas perangkat.
5. Pengguna menentukan lokasi perangkat.
6. Pengguna memasukkan konfigurasi MQTT.
7. Pengguna menyimpan perangkat.
8. Sistem memvalidasi seluruh input.
9. Sistem menyimpan perangkat ke database.
10. Marker perangkat otomatis muncul pada peta.

## 3.2 Form Add Device

### A. General Information

| Field | Type | Required |
|---|---|---|
| Device ID | Text | Yes |
| Device Name | Text | Yes |
| Description | Textarea | No |
| Category | Select | Yes |
| Manufacturer | Text | No |
| Installation Date | Date | No |

Device ID harus unik dan tidak boleh digunakan oleh perangkat lain.

Contoh Device ID:
- MERTANI-ARR-001
- AWS-MAPPI-001
- ESP32-SENSOR-001
- SMART-FARM-001

### B. Geographic Location

| Field | Type | Required |
|---|---|---|
| Latitude | Number | Yes |
| Longitude | Number | Yes |
| Address | Text | No |

Tersedia dua metode pengisian lokasi:

**Method 1: Manual Coordinates**

Pengguna memasukkan latitude dan longitude secara manual.

**Method 2: Select on Map**

Pengguna dapat memilih lokasi langsung pada peta.

Ketika pengguna mengklik lokasi pada peta, sistem otomatis mengisi nilai latitude dan longitude ke formulir.

Tampilkan preview lokasi sebelum perangkat disimpan.

### C. MQTT Configuration

| Field | Type | Required |
|---|---|---|
| MQTT Broker | Select | No |
| Subscribe Topic | Text | No |
| Publish Topic | Text | No |
| Payload Format | Select | No |

Contoh konfigurasi:

Device ID: AWS-MAPPI-001

MQTT Broker: EMQX

Subscribe Topic:
`mertani/aws/mappi32/data`

Publish Topic:
`mertani/aws/mappi32/command`

Payload Format: JSON

MQTT Topic harus disimpan sebagai konfigurasi perangkat, bukan ditulis secara permanen di source code.

Sistem harus mendukung beberapa topic untuk satu perangkat apabila dibutuhkan pada pengembangan berikutnya.

## 3.3 Save Device

Ketika pengguna menyimpan perangkat:

- Validasi Device ID.
- Pastikan Device ID belum digunakan.
- Validasi koordinat geografis.
- Pastikan latitude berada dalam rentang -90 sampai 90.
- Pastikan longitude berada dalam rentang -180 sampai 180.
- Validasi format MQTT Topic jika diisi.
- Simpan data perangkat ke database.
- Tampilkan notifikasi berhasil.
- Perbarui marker pada peta.

Jika validasi gagal, tampilkan pesan kesalahan yang jelas.

---

# 4. DEVICE IDENTIFICATION SYSTEM

Setiap perangkat wajib memiliki identitas unik.

Device ID digunakan sebagai identitas utama perangkat pada sistem.

Contoh:

| Device ID | Device Name | Category |
|---|---|---|
| AWS-001 | AWS Mini | Weather Station |
| ARR-001 | Automatic Rain Recorder | Rainfall Monitoring |
| FARM-001 | Smart Farming | Agriculture |
| WATER-001 | Water Monitoring | Water Quality |
| AIR-001 | Air Quality Monitoring | Environmental |

Ketentuan:

1. Device ID tidak boleh duplikat.
2. Device ID tidak boleh kosong.
3. Device ID digunakan untuk menghubungkan data MQTT dengan perangkat.
4. Device ID tidak boleh berubah secara otomatis.
5. Perubahan Device ID hanya dapat dilakukan melalui proses edit dengan validasi khusus.
6. Data historis perangkat harus tetap dapat diidentifikasi.
7. Device ID menjadi foreign reference bagi data telemetri perangkat.

Sistem juga harus memiliki database ID internal berupa UUID sebagai primary key agar relasi database tetap stabil meskipun Device ID mengalami perubahan melalui proses yang diizinkan.

---

# 5. MQTT INTEGRATION SYSTEM

## 5.1 General Concept

MQTT digunakan sebagai jalur komunikasi untuk menerima data dari perangkat IoT.

Sistem harus mendukung integrasi dengan MQTT Broker.

Konfigurasi broker dikelola secara terpusat sehingga beberapa perangkat dapat menggunakan broker yang sama.

## 5.2 MQTT Architecture

Alur komunikasi:

IoT Device → MQTT Broker → Backend MQTT Subscriber → Device Identification → Data Processing → Database → Web Dashboard

Penjelasan:

1. Perangkat IoT mengirimkan data ke MQTT Broker.
2. Backend terhubung ke broker menggunakan MQTT Client.
3. Backend melakukan subscribe ke topic yang telah dikonfigurasi.
4. Data yang masuk diperiksa berdasarkan konfigurasi topic.
5. Sistem mengidentifikasi perangkat berdasarkan Device ID atau pemetaan topic.
6. Payload diproses dan disimpan.
7. Dashboard menampilkan data terbaru.

## 5.3 Device Identification from MQTT

Setiap pesan MQTT harus dapat dihubungkan dengan perangkat yang benar.

Contoh payload:

```json
{
  "device_id": "AWS-001",
  "temperature": 29.5,
  "humidity": 78,
  "rainfall": 12.4,
  "timestamp": "2026-11-30T10:00:00Z"
}
```

Sistem menggunakan `device_id` untuk mengidentifikasi perangkat.

Jika payload tidak menyertakan Device ID, sistem dapat menggunakan pemetaan topic yang telah dikonfigurasi.

Jika identitas perangkat tidak dapat ditemukan, pesan tidak boleh dimasukkan ke perangkat lain secara otomatis.

Sistem dapat mencatat pesan tersebut sebagai unrecognized message untuk kebutuhan debugging.

## 5.4 MQTT Status

Status koneksi perangkat ditentukan berdasarkan waktu penerimaan data terakhir.

Contoh konfigurasi:

- Online: data diterima dalam 2 menit terakhir.
- Offline: tidak ada data selama lebih dari 2 menit.
- Unknown: perangkat belum pernah mengirim data.

Nilai timeout harus dapat dikonfigurasi.

Status koneksi aplikasi harus dibedakan dari status koneksi MQTT Broker.

Koneksi broker yang aktif tidak otomatis berarti seluruh perangkat online.

## 5.5 Data Processing

Sistem harus mampu:

- Menerima payload JSON.
- Memvalidasi struktur payload.
- Mengidentifikasi perangkat.
- Menyimpan data terbaru.
- Menyimpan histori data.
- Mencatat waktu penerimaan data.
- Menangani pesan yang tidak valid.
- Mencatat error komunikasi.

Penyimpanan data telemetri harus dipisahkan dari tabel utama perangkat.

---

# 6. DATABASE DESIGN

Database harus menggunakan struktur relasional dan mendukung penambahan perangkat secara dinamis.

## 6.1 Table: devices

Menyimpan informasi utama perangkat.

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| device_id | VARCHAR | Unique Device ID |
| name | VARCHAR | Device Name |
| description | TEXT | Description |
| category_id | UUID | Device Category |
| manufacturer | VARCHAR | Manufacturer |
| latitude | DECIMAL | Latitude |
| longitude | DECIMAL | Longitude |
| address | TEXT | Address |
| installation_date | DATE | Installation Date |
| is_active | BOOLEAN | Device Enabled |
| created_at | TIMESTAMP | Created Time |
| updated_at | TIMESTAMP | Updated Time |

## 6.2 Table: device_categories

Menyimpan kategori perangkat.

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| name | VARCHAR | Category Name |
| description | TEXT | Description |
| icon | VARCHAR | Icon |
| created_at | TIMESTAMP | Created Time |

Kategori awal:

- Weather Station
- Agriculture
- Water Monitoring
- Air Quality
- Industrial IoT
- Energy Monitoring
- Other

Kategori dapat ditambahkan dan diubah melalui pengaturan.

## 6.3 Table: mqtt_brokers

Menyimpan konfigurasi MQTT Broker.

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| name | VARCHAR | Broker Name |
| host | VARCHAR | Broker Host |
| port | INTEGER | Broker Port |
| protocol | VARCHAR | MQTT / MQTTS / WebSocket |
| username | VARCHAR | Username |
| password | TEXT | Encrypted Password |
| client_id | VARCHAR | Client Identifier |
| is_active | BOOLEAN | Active Status |
| created_at | TIMESTAMP | Created Time |

Password wajib disimpan secara terenkripsi dan tidak boleh dikirim ke frontend.

## 6.4 Table: device_topics

Menyimpan konfigurasi MQTT Topic setiap perangkat.

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| device_id | UUID | Reference to Devices |
| broker_id | UUID | Reference to Broker |
| topic | VARCHAR | MQTT Topic |
| topic_type | VARCHAR | Subscribe / Publish |
| payload_format | VARCHAR | JSON / Text / Other |
| created_at | TIMESTAMP | Created Time |

Satu perangkat dapat memiliki lebih dari satu MQTT Topic.

## 6.5 Table: device_telemetry

Menyimpan data sensor yang diterima.

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| device_id | UUID | Reference to Devices |
| topic_id | UUID | Reference to Device Topics |
| payload | JSON | Original Payload |
| received_at | TIMESTAMP | Server Receive Time |
| device_timestamp | TIMESTAMP | Device Timestamp |

Data historis tidak boleh dihapus ketika pengguna hanya mengubah informasi perangkat.

## 6.6 Table: device_status

Menyimpan informasi status terakhir.

| Column | Type | Description |
|---|---|---|
| id | UUID | Primary Key |
| device_id | UUID | Reference to Devices |
| status | VARCHAR | Online / Offline / Unknown |
| last_seen | TIMESTAMP | Last Communication |
| last_payload | JSON | Latest Payload |
| updated_at | TIMESTAMP | Last Update |

Status dapat dihitung dari data terakhir atau diperbarui oleh backend melalui proses terjadwal.

---

# 7. USER INTERFACE DESIGN

## 7.1 Design Direction

Gunakan gaya desain:

**Modern Professional IoT Dashboard**

Karakter desain:

- Clean and modern.
- Minimalist.
- Professional.
- Informative.
- Easy to navigate.
- Map-focused.
- Responsive.

Hindari tampilan yang terlalu ramai, terlalu banyak warna, dan terlalu banyak elemen dekoratif.

## 7.2 Color System

Gunakan kombinasi warna berikut:

| Element | Color |
|---|---|
| Primary | #2563EB |
| Background | #F8FAFC |
| Surface | #FFFFFF |
| Text Primary | #0F172A |
| Text Secondary | #64748B |
| Success | #16A34A |
| Warning | #EAB308 |
| Danger | #DC2626 |
| Border | #E2E8F0 |

Sediakan dark mode sebagai opsi tambahan.

## 7.3 Typography

Gunakan font:

- Inter
- Plus Jakarta Sans

Aturan typography:

- Heading harus jelas.
- Informasi penting menggunakan font weight lebih tebal.
- Data teknis seperti Device ID dan MQTT Topic dapat menggunakan font monospace.
- Gunakan ukuran teks yang konsisten.

## 7.4 Main Dashboard Layout

Layout desktop:

**Sidebar**
- Logo Application
- Overview
- Device Map
- Devices
- MQTT Connections
- Settings

**Top Navigation**
- Search
- Notification
- Theme Switcher
- User Profile

**Main Content**
- Dashboard Statistics
- Interactive Map
- Device List / Quick Access
- Device Activity

Peta harus menjadi elemen visual terbesar pada halaman dashboard.

## 7.5 Map Layout

Peta menggunakan sebagian besar area konten utama.

Elemen pada peta:

- Device Markers
- Map Search
- Zoom Controls
- Map Layer Selector
- Device Filter
- Current View Information

Tambahkan panel statistik kecil pada bagian atas peta.

Pada desktop, daftar perangkat dapat ditampilkan dalam panel samping yang dapat dibuka dan ditutup.

Pada mobile, panel perangkat menggunakan bottom sheet agar peta tetap mudah digunakan.

## 7.6 Device Popup Design

Popup memiliki desain card sederhana.

Struktur:

```text
+--------------------------------------+
| AWS Mini                       [X]   |
| AWS-001                              |
|--------------------------------------|
| Status          ONLINE               |
| Category        Weather Station      |
| Location        Yogyakarta           |
| Last Seen       10:30:25              |
|--------------------------------------|
| MQTT Topic                           |
| mertani/aws/data                     |
|--------------------------------------|
| [View Details]       [Edit Device]   |
+--------------------------------------+
```

Gunakan warna status sesuai kondisi perangkat.

## 7.7 Device Management Page

Tampilan berupa tabel yang mudah dibaca.

Kolom:

- Device ID
- Device Name
- Category
- Location
- MQTT Topic
- Status
- Last Seen
- Actions

Actions:

- View
- Edit
- Delete

Tambahkan tombol Add Device pada bagian atas.

---

# 8. APPLICATION PAGES

Aplikasi minimal memiliki halaman berikut:

## 8.1 Overview

Halaman ringkasan perangkat.

Konten:
- Total Devices.
- Online Devices.
- Offline Devices.
- Unknown Devices.
- Device Categories.
- Device Activity.
- Map Preview.

## 8.2 Device Map

Halaman utama untuk melihat persebaran perangkat.

Konten:
- Full Interactive Map.
- Device Markers.
- Device Popup.
- Search.
- Filter.
- Map Controls.

## 8.3 Devices

Halaman pengelolaan seluruh perangkat.

Konten:
- Device Table.
- Add Device.
- Edit Device.
- Delete Device.
- Search and Filter.

## 8.4 Device Details

Halaman informasi detail perangkat.

Konten:
- General Information.
- Geographic Information.
- MQTT Configuration.
- Latest Telemetry.
- Device Status.
- Activity History.

## 8.5 MQTT Connections

Halaman pengelolaan broker.

Konten:
- Broker List.
- Add Broker.
- Edit Broker.
- Delete Broker.
- Connection Status.
- Test Connection.

## 8.6 Settings

Pengaturan aplikasi.

Konten:
- Application Configuration.
- Map Configuration.
- Device Categories.
- Device Offline Timeout.
- Theme Settings.
- User Management.

---

# 9. BUSINESS RULES

Aturan berikut wajib diterapkan pada seluruh sistem.

## 9.1 Device Rules

1. Setiap perangkat harus mempunyai Device ID unik.
2. Setiap perangkat harus memiliki nama.
3. Setiap perangkat harus memiliki kategori.
4. Setiap perangkat harus memiliki koordinat lokasi yang valid.
5. MQTT Topic bersifat opsional saat pendaftaran perangkat.
6. Perangkat yang tidak memiliki MQTT Topic tetap dapat ditampilkan pada peta.
7. Perangkat dapat diedit kapan saja.
8. Perangkat dapat dihapus dengan konfirmasi.
9. Penghapusan perangkat harus memperhatikan relasi data historis.
10. Perangkat yang dinonaktifkan tidak dihapus dari database.

## 9.2 Map Rules

1. Marker dibuat berdasarkan koordinat database.
2. Setiap marker mewakili satu perangkat.
3. Marker harus memiliki status visual.
4. Klik marker membuka popup.
5. Perubahan koordinat harus memperbarui posisi marker.
6. Marker perangkat nonaktif dapat disembunyikan melalui filter.
7. Perangkat dengan koordinat tidak valid tidak boleh ditampilkan pada peta.

## 9.3 MQTT Rules

1. Setiap pesan harus dapat diidentifikasi.
2. Data yang tidak dikenal tidak boleh dimasukkan ke perangkat lain.
3. MQTT Topic harus dapat dikonfigurasi.
4. Status perangkat berdasarkan komunikasi terakhir.
5. Broker yang terputus harus menampilkan status disconnected.
6. Kegagalan menerima pesan harus dicatat.
7. Sistem harus dapat melakukan reconnect ketika koneksi MQTT terputus.

## 9.4 Delete Rules

Ketika perangkat dihapus:

- Tampilkan dialog konfirmasi.
- Berikan informasi Device ID dan nama perangkat.
- Jangan menghapus data historis secara otomatis.
- Gunakan soft delete atau mekanisme arsip.
- Pastikan perangkat yang diarsipkan tidak muncul pada daftar aktif.
- Pastikan data historis tetap dapat diakses sesuai kebijakan retensi.

---

# 10. TECHNICAL ARCHITECTURE

## 10.1 Recommended Technology Stack

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide Icons

**Map**
- Leaflet
- React Leaflet
- OpenStreetMap

**Backend**
- Next.js API Routes atau backend service terpisah.
- Node.js.
- MQTT.js.

**Database**
- PostgreSQL.
- PostGIS (opsional untuk kebutuhan geografis lanjutan).

**Realtime Communication**
- MQTT.
- WebSocket atau Server-Sent Events untuk mengirim pembaruan dari backend ke frontend.

**Authentication**
- Secure authentication.
- Role-based access control.

## 10.2 System Architecture

```text
+---------------------------+
|       IoT Devices         |
| ESP32 / AWS / Sensors     |
+-------------+-------------+
              |
              | MQTT Publish
              |
+-------------v-------------+
|        MQTT Broker        |
|       EMQX / HiveMQ       |
+-------------+-------------+
              |
              | Subscribe
              |
+-------------v-------------+
|      Backend Service      |
|---------------------------|
| MQTT Subscriber           |
| Device Identification     |
| Payload Processing        |
| Device Status Management  |
| API Service               |
+-------------+-------------+
              |
              |
+-------------v-------------+
|       PostgreSQL          |
|---------------------------|
| Devices                   |
| Device Categories         |
| MQTT Brokers              |
| Device Topics             |
| Device Telemetry          |
| Device Status             |
+-------------+-------------+
              |
              | API / WebSocket
              |
+-------------v-------------+
|       Next.js Web         |
|---------------------------|
| Dashboard                 |
| Interactive Map           |
| Device Management         |
| Device Details            |
| MQTT Configuration        |
+---------------------------+
```

## 10.3 Frontend and Backend Separation

Frontend tidak boleh berkomunikasi langsung dengan database.

Frontend menggunakan API untuk mengambil dan mengubah data.

Backend bertanggung jawab terhadap:

- Validasi input.
- Pengelolaan perangkat.
- Pengelolaan MQTT.
- Pemrosesan payload.
- Pengelolaan status perangkat.
- Penyimpanan data.
- Pengamanan kredensial.

## 10.4 Realtime Update

Pembaruan data harus dilakukan tanpa refresh halaman.

Ketika data MQTT diterima:

1. Backend menyimpan data.
2. Backend memperbarui last_seen.
3. Backend memperbarui status perangkat.
4. Backend mengirim event ke frontend.
5. Frontend memperbarui informasi popup, status, dan statistik.

Hindari polling terlalu sering jika menggunakan WebSocket atau SSE.

---

# 11. API DESIGN

API harus dibuat terstruktur dan konsisten.

Endpoint utama:

## Device API

| Method | Endpoint | Function |
|---|---|---|
| GET | /api/devices | Get All Devices |
| GET | /api/devices/:id | Get Device Detail |
| POST | /api/devices | Create Device |
| PUT | /api/devices/:id | Update Device |
| DELETE | /api/devices/:id | Archive Device |
| GET | /api/devices/map | Get Map Devices |

## Category API

| Method | Endpoint | Function |
|---|---|---|
| GET | /api/categories | Get Categories |
| POST | /api/categories | Create Category |
| PUT | /api/categories/:id | Update Category |
| DELETE | /api/categories/:id | Delete Category |

## MQTT API

| Method | Endpoint | Function |
|---|---|---|
| GET | /api/brokers | Get Brokers |
| POST | /api/brokers | Add Broker |
| PUT | /api/brokers/:id | Update Broker |
| DELETE | /api/brokers/:id | Delete Broker |
| POST | /api/brokers/:id/test | Test Connection |

## Telemetry API

| Method | Endpoint | Function |
|---|---|---|
| GET | /api/devices/:id/telemetry | Get Telemetry |
| GET | /api/devices/:id/latest | Get Latest Data |
| GET | /api/devices/:id/history | Get History |

Seluruh endpoint harus memiliki validasi, autentikasi, dan penanganan error.

---

# 12. SECURITY REQUIREMENTS

Keamanan aplikasi wajib diperhatikan.

1. Gunakan autentikasi untuk mengakses dashboard.
2. Password pengguna harus di-hash.
3. Kredensial MQTT tidak boleh ditampilkan di frontend.
4. Gunakan environment variables untuk konfigurasi sensitif.
5. Gunakan HTTPS pada deployment.
6. Validasi semua input pengguna.
7. Lindungi API dari akses tidak sah.
8. Terapkan pembatasan akses berdasarkan role.
9. Gunakan proteksi terhadap SQL Injection.
10. Simpan log aktivitas penting.
11. Jangan menyimpan password dalam bentuk plaintext.
12. Jangan mengekspos MQTT Broker credentials melalui API publik.

Role awal:

- Administrator: akses penuh.
- Operator: melihat dan mengelola perangkat.
- Viewer: hanya melihat dashboard dan informasi perangkat.

---

# 13. RESPONSIVE DESIGN

Aplikasi harus mendukung:

- Desktop.
- Laptop.
- Tablet.
- Smartphone.

Ketentuan:

**Desktop**
- Sidebar tetap terlihat.
- Peta menggunakan area utama.
- Popup berada di atas peta.
- Device List menggunakan panel samping.

**Tablet**
- Sidebar dapat diciutkan.
- Peta menyesuaikan lebar layar.
- Panel detail dapat dibuka dan ditutup.

**Mobile**
- Gunakan navigasi yang ringkas.
- Peta menjadi tampilan utama.
- Informasi marker menggunakan bottom sheet.
- Form perangkat menggunakan tampilan full-screen atau modal yang nyaman.
- Tabel dapat berubah menjadi card list.

Pastikan seluruh tombol dan elemen interaktif mudah disentuh.

---

# 14. PERFORMANCE REQUIREMENTS

1. Gunakan pagination pada daftar perangkat.
2. Gunakan clustering untuk marker ketika jumlah perangkat banyak.
3. Ambil data peta berdasarkan kebutuhan.
4. Hindari memuat seluruh histori telemetri sekaligus.
5. Gunakan indexing pada Device ID dan kolom relasi.
6. Gunakan WebSocket atau SSE untuk pembaruan realtime.
7. Terapkan debounce pada pencarian.
8. Optimalkan rendering marker.
9. Gunakan lazy loading untuk komponen yang tidak langsung dibutuhkan.
10. Pastikan peta tetap responsif ketika jumlah perangkat bertambah.

---

# 15. ERROR HANDLING

Sistem harus memberikan pesan yang jelas untuk setiap kegagalan.

Contoh:

| Condition | Message |
|---|---|
| Duplicate Device ID | Device ID already exists |
| Invalid Coordinates | Please enter valid coordinates |
| MQTT Connection Failed | Unable to connect to MQTT Broker |
| Invalid Topic | Invalid MQTT Topic |
| Device Not Found | Device not found |
| Database Error | Unable to save device |
| Network Error | Connection lost. Please try again |

Gunakan toast notification untuk keberhasilan dan kegagalan operasi.

Sediakan loading state, empty state, dan error state pada setiap halaman.

---

# 16. DEVELOPMENT PHASES

Pengembangan dilakukan secara bertahap agar setiap bagian dapat diuji.

## Sprint 1 — Foundation & UI

- Setup project Next.js.
- Setup TypeScript dan Tailwind CSS.
- Setup shadcn/ui.
- Membuat layout dashboard.
- Membuat sidebar dan navigation.
- Membuat halaman overview.
- Integrasi peta OpenStreetMap.
- Membuat desain responsif.

## Sprint 2 — Device Management

- Membuat database.
- Membuat tabel perangkat.
- Membuat kategori perangkat.
- Membuat Add Device.
- Membuat Edit Device.
- Membuat Delete Device.
- Membuat Device ID validation.
- Membuat koordinat picker.
- Menampilkan marker dari database.

## Sprint 3 — Device Details

- Membuat popup marker.
- Membuat halaman detail perangkat.
- Membuat pencarian perangkat.
- Membuat filter kategori.
- Membuat filter status.
- Membuat device list.
- Membuat map-device synchronization.

## Sprint 4 — MQTT Integration

- Membuat MQTT Broker Management.
- Menghubungkan MQTT Client.
- Membuat topic subscription.
- Membuat payload processor.
- Mengidentifikasi perangkat dari MQTT.
- Menyimpan telemetry.
- Mengelola online/offline status.

## Sprint 5 — Realtime & Optimization

- Implementasi WebSocket atau SSE.
- Realtime device status.
- Realtime telemetry update.
- Marker clustering.
- Optimasi performa.
- Error handling.

## Sprint 6 — Security & Deployment

- Authentication.
- Role-based access.
- Security validation.
- Database backup.
- Production configuration.
- Deployment.
- Final testing.

---

# 17. ACCEPTANCE CRITERIA

Aplikasi dinyatakan memenuhi kebutuhan utama apabila:

- [ ] Pengguna dapat membuka dashboard.
- [ ] Peta dapat ditampilkan dengan benar.
- [ ] Pengguna dapat menambahkan perangkat secara manual.
- [ ] Pengguna dapat memasukkan Device ID.
- [ ] Sistem menolak Device ID duplikat.
- [ ] Pengguna dapat memilih koordinat melalui peta.
- [ ] Pengguna dapat memasukkan MQTT Topic.
- [ ] Perangkat tersimpan pada database.
- [ ] Marker otomatis muncul setelah perangkat ditambahkan.
- [ ] Klik marker menampilkan popup perangkat yang benar.
- [ ] Popup menampilkan informasi general device.
- [ ] Pengguna dapat membuka detail perangkat.
- [ ] Pengguna dapat mengubah informasi perangkat.
- [ ] Pengguna dapat menghapus atau mengarsipkan perangkat.
- [ ] Perubahan koordinat memperbarui posisi marker.
- [ ] Pengguna dapat mencari perangkat.
- [ ] Pengguna dapat memfilter perangkat.
- [ ] MQTT dapat menerima data dari perangkat.
- [ ] Data MQTT dapat dihubungkan dengan Device ID yang benar.
- [ ] Status perangkat dapat diperbarui berdasarkan data terakhir.
- [ ] Dashboard dapat menampilkan pembaruan realtime.
- [ ] Aplikasi berjalan dengan baik pada desktop dan mobile.

---

# 18. FINAL DEVELOPMENT PRINCIPLES

Seluruh proses pengembangan wajib mengikuti prinsip berikut:

1. **Dynamic Device Management**  
   Perangkat harus dapat ditambah, diubah, dan dihapus melalui antarmuka aplikasi. Tidak boleh ada perangkat yang harus didaftarkan secara manual melalui source code.

2. **Single Source of Truth**  
   Database menjadi sumber utama informasi perangkat. Peta, tabel, popup, dan statistik harus menggunakan data yang sama.

3. **Unique Device Identification**  
   Setiap perangkat harus mempunyai Device ID unik.

4. **Map-Centric Experience**  
   Peta menjadi elemen utama aplikasi dan harus mudah digunakan.

5. **Modular Architecture**  
   Setiap fitur dibuat dalam modul terpisah agar mudah dikembangkan.

6. **Scalable Design**  
   Sistem harus dapat menampung penambahan perangkat dalam jumlah besar.

7. **Realtime Ready**  
   Arsitektur harus mendukung pembaruan data dan status secara realtime.

8. **Secure by Design**  
   Seluruh kredensial, komunikasi, dan akses API harus dikelola dengan aman.

9. **Consistent UI/UX**  
   Semua halaman harus menggunakan design system yang konsisten.

10. **Maintainable Code**  
    Gunakan struktur kode yang terorganisasi, reusable components, TypeScript, dan dokumentasi teknis.

---

# END OF SPECIFICATION

Dokumen ini menjadi acuan utama dalam pembangunan IoT Device Mapping & Management System. Seluruh fitur, struktur database, arsitektur, desain, dan aturan bisnis harus mengacu pada spesifikasi ini.