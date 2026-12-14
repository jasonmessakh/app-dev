import { LIKERT, type FormDef } from "./types";

const SI = ["Suami", "Istri", "Suami dan Istri"];

export const individuForm: FormDef = {
  id: "individu",
  title: "Form Pendaftaran Murid Bina Iman Keluarga Sahabat Kristus (Sesi 2)",
  intro: "Form ini diisi oleh suami dan istri secara terpisah (masing-masing mengisi tanpa dirundingkan jawabannya). Mohon menjawab sesuai keadaan yang sebenarnya.",
  sections: [
    { title: "Data Diri", fields: [
      { name: "email", label: "Email", type: "email", required: true },
      { name: "birthday", label: "Tanggal lahir", type: "date", required: true },
    ]},
    { title: "Hubungan dengan Kristus", fields: [
      { name: "siapaOrangMemperkenalkan", label: "Siapa orang yang Anda ingat pertama kali memperkenalkan Anda akan keselamatan dalam Kristus?", type: "radio", required: true, options: [
        "Kakek / Nenek", "Family dekat (Paman / Bibi / Sepupu)", "Ayah", "Ibu", "Ayah dan Ibu", "Saudara Kandung",
        "Guru sekolah minggu / Guru sekolah", "Pembimbing remaja / pemuda", "Penginjil / pendeta di gereja",
        "Missionary / hamba Tuhan dari luar gereja tempat saya beribadah", "Teman / tetangga / kenalan",
        "Orang asing yang saya ketemu di suatu saat", "Saya mencari sendiri", "Mimpi / peristiwa supranatural yang tidak saya duga"] },
      { name: "kapanMenerimaKristus", label: "Kapan pertama kali Anda menerima Kristus sebagai juruselamat Anda?", type: "radio", required: true, options: [
        "Di bawah usia 7 tahun", "Antara 7-9 tahun", "Antara 10-12 tahun", "Antara 13-15 tahun", "Antara 16-19 tahun",
        "Di atas usia 19 tahun sebelum menikah", "Sesudah menikah, sebelum dikaruniai anak", "Setelah dikaruniai anak",
        "Belum sampai sekarang", "Tidak ingat waktu tertentu, pengalaman keselamatan saya merupakan proses jangka panjang", "Tidak yakin"] },
      { name: "alasanMenjadiPengikut", label: "Apa alasan yang membuat Anda mengambil keputusan untuk menjadi pengikut Kristus?", type: "textarea", required: true },
      { name: "gerejaRutin", label: "Gereja di mana Anda sekarang secara rutin beribadah (3 bulan terakhir)", type: "text", required: true },
      { name: "frekuensiIbadah", label: "Berapa sering rata-rata Anda beribadah di gereja tersebut pada hari Minggu (3 bulan terakhir)?", type: "radio", required: true, options: [
        "Kurang dari sekali dalam sebulan", "2x / bulan", "3x / bulan", "Setiap minggu", "Setiap minggu, namun tidak di satu tempat tertentu",
        "Tidak menentu", "Dalam 3 bulan terakhir, saya tidak ke gereja sama sekali"] },
      { name: "bertumbuhMelalui", label: "Selain melalui kebaktian di gereja, saya bertumbuh dalam iman melalui (bisa pilih lebih dari 1)", type: "checkbox", options: [
        "Bina Iman Keluarga (\"Sahabat Kristus\"/sejenisnya)", "Pelajaran agama di sekolah", "Kebaktian di sekolah/retret yang diadakan oleh sekolah",
        "Kelompok Kecil/Kelompok pemuridan/KTB (sebelum menikah)", "Persekutuan wilayah/Komsel (setelah menikah)", "Persekutuan kantor", "Seminar-seminar",
        "Kelompok Baca Gali Alkitab/Kelas Penggalian Alkitab", "Relasi pribadi dengan seseorang (mentor/coach)", "Radio/podcast/youtube", "Medsos", "Lain-lain"] },
      { name: "kehidupanDoa", label: "Kehidupan doa saya (bisa pilih lebih dari 1)", type: "checkbox", options: [
        "Saya punya waktu pribadi sendiri setiap hari", "Secara rutin saya berdoa \"bersama\" (bukan hanya \"untuk\") anak setiap hari",
        "Secara rutin saya berdoa bersama pasangan, minimal sebulan sekali", "Saya mempunyai kebiasaan melakukan persekutuan doa bersama beberapa orang percaya lain"] },
      { name: "menikmatiDoa", label: "Saya menikmati kehadiran Tuhan dalam doa pribadi saya", type: "radio", required: true, options: LIKERT },
      { name: "caraBelajarAlkitab", label: "Dalam mempelajari Alkitab secara pribadi, yang paling rutin/sering saya lakukan dalam 3 bulan terakhir", type: "radio", required: true, options: [
        "Menggunakan aplikasi renungan Alkitab (Youversion, ODB online, Olive Tree, Blue Letter, dll.)", "Menggunakan buku renungan (Renungan harian, Saat Teduh, Santapan Harian, dll.)",
        "Bergabung dalam komunitas Whatsapp Baca Alkitab Bersama setahun", "Menggunakan Metode Baca Gali Alkitab, atau semacam itu",
        "Hanya Alkitab saja, tanpa komunitas/app, secara sistematis", "Hanya Alkitab saja, random, sesuai kebutuhan",
        "Pada saat mendapat post di facebook/whatsapp/line, apa saja yang bernuansa Alkitab", "Buku devotional tertentu",
        "Hanya mendengar kotbah di gereja", "Hanya mendengar kotbah di radio/podcast/youtube"] },
      { name: "pengenalanAlkitab", label: "Pengenalan saya tentang Alkitab", type: "radio", required: true, options: ["1. Sangat kurang", "2. Kurang", "3. Biasa saja", "4. Baik", "5. Sangat baik"] },
      { name: "yesusAdalah", label: "Bagi saya, Yesus Kristus adalah", type: "textarea", required: true },
      { name: "saatTeduh", label: "Saat Teduh/Renungan Pribadi, saya lakukan", type: "radio", required: true, options: [
        "Setiap hari secara teratur", "Minimal 2x/minggu", "Minimal 4X/bulan", "Ketika sempat saja, dengan waktu yang tak menentu",
        "Saya tidak terbiasa melakukan saat teduh/renungan pribadi", "Saya tidak mengerti apa yang dimaksudkan dengan saat teduh/renungan pribadi"] },
      { name: "medsosRohani", label: "Medsos yang paling nyaman untuk saya dalam komunitas rohani adalah", type: "radio", required: true,
        options: ["Whatsapp", "Line", "Telegram", "Instagram", "Facebook", "Email", "Tidak ada"] },
      { name: "pengalamanKTB", label: "Pengalaman saya dalam kelompok kecil/Kelompok Tumbuh Bersama", type: "radio", required: true, options: [
        "Saya belum pernah dengar istilah itu", "Sudah mengenal tentang KK/KTB tapi belum pernah ikut", "Pernah ikut sebentar saja, sudah tidak lagi",
        "Pernah ikut dalam waktu lama hanya sebatas sebagai anggota pasif", "Pernah ikut dalam waktu lama sebagai anggota aktif", "Pernah memimpin",
        "Masih terlibat aktif dalam KK/KTB sampai sekarang"] },
      { name: "ktbDi", label: "Jika masih terlibat aktif dalam KK/KTB sampai sekarang, di", type: "text",
        showIf: { name: "pengalamanKTB", equals: "Masih terlibat aktif dalam KK/KTB sampai sekarang" } },
      { name: "pergumulan", label: "Mengenai pergumulan rohani pribadi", type: "radio", options: [
        "Saya sangat membutuhkan bimbingan segera/konseling", "Jika ada kesempatan saya ingin berbicara secara pribadi tentang pergumulan saya", "Lain-lain"] },
      { name: "pergumulanCatatan", label: "Jika memilih lain-lain, silakan jelaskan mengenai pergumulan pribadi rohani Anda", type: "textarea",
        showIf: { name: "pergumulan", equals: "Lain-lain" } },
    ]},
    { title: "Marriage & Parenting", fields: [
      { name: "usiaMenikah", label: "Usia pada saat menikah", type: "number", required: true },
      { name: "keputusanUmum", label: "Dalam pengambilan keputusan, secara umum yang paling berperan adalah", type: "radio", required: true, options: SI },
      { name: "keputusanKeuangan", label: "Dalam hal KEUANGAN, pengambilan keputusan paling banyak dilakukan oleh", type: "radio", required: true, options: SI },
      { name: "keputusanDisiplin", label: "Dalam hal MENDISIPLIN ANAK, pengambilan keputusan paling banyak dilakukan oleh", type: "radio", required: true, options: SI },
      { name: "keputusanSekolah", label: "Dalam penentuan sekolah/pendidikan formal anak, pengambilan keputusan paling banyak dilakukan oleh", type: "radio", required: true, options: SI },
      { name: "keputusanRohani", label: "Dalam hal pendidikan rohani anak, pengambilan keputusan paling banyak dilakukan oleh", type: "radio", required: true, options: SI },
      { name: "akhirPerbedaan", label: "Pada umumnya perbedaan pendapat dengan pasangan berakhir dengan", type: "radio", required: true,
        options: ["Didiamkan sampai masalah terlupakan", "Salah satu menghindar", "Saling tidak bicara sampai beberapa waktu", "Lain-lain"] },
      { name: "caraPenyelesaian", label: "Cara penyelesaian perbedaan pendapat dengan pasangan yang biasa saya lakukan", type: "textarea", required: true },
      { name: "yangMengalah", label: "Dalam pertengkaran/konflik, yang biasanya mengalah adalah", type: "radio", required: true, options: SI },
      { name: "pindahRumah", label: "Sejak pernikahan sampai sekarang, kami pindah rumah", type: "radio", required: true, options: ["Belum pernah", "1 kali", "2 kali", "3 kali", "4 kali atau lebih"] },
      { name: "usiaSaatAnakLahir", label: "Usia Anda ketika anak (yang didaftarkan; jika lebih dari satu, yang paling besar) dilahirkan", type: "number", required: true },
      { name: "ayahMendampingi", label: "Apakah ketika anak dilahirkan, ayah mendampingi ibu?", type: "radio", required: true, options: ["Ya", "Tidak"] },
      { name: "alasanTidakMendampingi", label: "Jika ayah tidak mendampingi, apa alasannya?", type: "textarea", showIf: { name: "ayahMendampingi", equals: "Tidak" } },
      { name: "seharusnyaMengajarIman", label: "Menurut Anda, siapakah yang seharusnya mengajarkan iman kepada anak Anda?", type: "textarea", required: true },
      { name: "realitaPembinaIman", label: "Dalam realita saat ini, siapakah yang paling banyak berperan dalam membina iman anak Anda?", type: "radio", required: true, options: [
        "Ayah", "Ibu", "Ayah dan Ibu", "Guru Sekolah Minggu", "Guru sekolah formal (atau guru agama)", "Orangtua/mertua Anda (opa/oma)", "Pembantu", "Suster"] },
      { name: "bukuPendidikan", label: "Judul buku/pengarang tentang pendidikan yang paling mempengaruhi Anda (jika ada)", type: "text" },
      { name: "seminarPendidikan", label: "Seminar/pembicara seminar pendidikan yang paling mempengaruhi Anda (jika ada)", type: "text" },
      { name: "bukuIman", label: "Judul buku/pengarang tentang pendalaman Alkitab/iman Kristen yang paling mempengaruhi Anda (jika ada)", type: "text" },
      { name: "seminarIman", label: "Seminar/pembicara pembinaan iman Kristen yang paling mempengaruhi Anda (jika ada)", type: "text" },
      { name: "jamHariKerja", label: "Berapa jam/hari dalam hari kerja (Senin–Jumat) Anda berinteraksi dengan anak?", type: "radio", required: true,
        options: ["Kurang dari 1 jam", "1-3 jam", "3-5 jam", "5-10 jam", "Lebih dari 10 jam"] },
      { name: "jamSeminggu", label: "Berapa jam dalam seminggu waktu yang Anda sediakan untuk berinteraksi dengan anak Anda?", type: "radio", required: true,
        options: ["Kurang dari 5 jam", "5-10 jam", "10-15 jam", "Lebih dari 15 jam"] },
      { name: "gadget", label: "Tandai hal yang terjadi dalam keluarga Anda", type: "checkbox", options: [
        "Anak saya memiliki gadget sendiri", "Anak saya boleh memakai gadget saya, selama saya sedang tidak gunakan",
        "Anak saya boleh memakai gadget saya hanya pada batasan-batasan yang sudah saya tetapkan bersama pasangan saya",
        "Anak saya sama sekali tidak boleh menyentuh gadget", "Anak saya sama sekali tidak boleh melihat gadget"] },
      { name: "relasiPasangan", label: "Tandai hal yang terjadi dalam relasi Anda dengan pasangan", type: "checkbox", options: [
        "Anak-anak kami sering melihat kami bertengkar", "Ketika kami bertengkar, kami mencari tempat yang tidak dilihat anak/anak-anak",
        "Saya punya waktu khusus untuk berbicara hanya berdua dengan pasangan", "Saya dan pasangan saya punya waktu khusus pergi keluar rumah berdua",
        "Saya sulit meninggalkan anak, walau hanya sebentar saja", "Anak saya selalu bersama dengan saya 24 jam/7 hari",
        "Saya ingin bisa menitipkan anak sebentar saja, tapi saya tidak punya siapa-siapa yang bisa dititipkan",
        "Ketika berpisah dengan anak, hati saya merasa tidak tenang", "Ketika berpisah dengan anak, saya melihat pasangan saya gelisah/penuh kekhawatiran",
        "Kalau boleh memilih, saya lebih memilih anak tidur sendiri terpisah dengan kami", "Pada kenyataannya, anak saya selalu tidur bersama kami"] },
      { name: "alatHiburan", label: "Alat hiburan yang biasa dipakai oleh anak saya", type: "checkbox",
        options: ["Computer", "Playstation", "Alat / mainan elektronik lain", "Tidak ada"] },
      { name: "teladanOrangtua", label: "Nama-nama orang yang menjadi teladan saya sebagai seorang ibu atau ayah", type: "text" },
      { name: "teladanPasangan", label: "Nama-nama orang yang menjadi teladan saya sebagai suami atau istri", type: "text" },
      { name: "percayaDiriMendidik", label: "Rasa percaya diri saya dalam cara saya mendidik anak", type: "radio", required: true, options: ["1", "2", "3", "4", "5"] },
      { name: "kepuasanRelasi", label: "Kepuasan saya terhadap relasi saya dengan pasangan", type: "radio", required: true, options: ["1", "2", "3", "4", "5"] },
    ]},
    { title: "Penutup", fields: [
      { name: "pertanyaanLain", label: "Pertanyaan yang belum terjawab / catatan untuk kami", type: "textarea" },
      { name: "jujur", label: "Saya mengisi form ini dengan jujur", type: "radio", required: true, options: [
        "Ya, seluruhnya", "Sebagian tidak bisa saya pastikan kebenarannya", "Sulit menjawab dengan apa adanya untuk sebagian besar dari form ini", "No comment"] },
    ]},
  ],
};
