// users.js fayli

// Muddat tugaganda nima bo'lsin?
// false = kitob ochiq qoladi, "Bonus hisobdasiz" deb turadi (o'zingiz o'chirasiz)
// true  = kitob avtomatik yopiladi
const AVTO_YOPISH = true;
const OBUNA_KUNI = 35;   // jadvalda yo'q kitoblar uchun

// Har bir kitobning obuna muddati (kun). Raqamlarni o'zingizga moslang.
const KITOB_KUNI = {
    eway1: 35, eway2: 35,
    ess1: 35, ess2: 35, ess3: 35, ess4: 35, ess5: 35, ess6: 35
};

// ===== OBUNACHILAR: faqat shu yerni tahrirlaysiz =====
// boshlandi: "2026-12-24"        -> har bir kitob muddati jadvaldan olinadi
// tugaydi:   "2027-01-10"        -> shu kun oxirigacha
// tugaydi:   "2027-01-10 18:00"  -> aniq soatgacha (Toshkent vaqti)
// Sanalarni har doim shu ko'rinishda yozing: YIL-OY-KUN
const obunalar = {
    "651936747": [
        { boshlandi: "2026-12-24", kitoblar: ["eway1", "eway2", "ess1", "ess2", "ess3", "ess4", "ess5", "ess6"] }
    ],
    "1219146340": [
        { boshlandi: "2026-12-25 23:36", kitoblar: ["ess1", "ess2", "ess3", "ess4", "ess5", "ess6"] }
    ],
    "7363384471": [
        { boshlandi: "2026-11-21 08:53", kitoblar: ["ess1", "ess2", "ess3", "ess4", "ess5", "ess6"] }
    ]
    // Yangi xaridorni shu yerga qo'shasiz (oldingi qatordan keyin vergul qo'ying)
};

// ===== PASTDAGI KODGA TEGMANG =====
function tugashVaqti(o, kod) {
    const matn = o.tugaydi || o.boshlandi;
    if (!matn) return NaN;
    const [sana, soat] = matn.trim().split(" ");
    const vaqt = soat || (o.tugaydi ? "23:59" : "00:00");
    const t = new Date(sana + "T" + vaqt + ":00+05:00").getTime();
    return o.tugaydi ? t : t + (KITOB_KUNI[kod] || OBUNA_KUNI) * 86400000;
}

// { userId: { kitobKodi: tugashVaqti } }
const muddatlar = {};
// Eski kodlar (index, chapters, training) ishlashi uchun avvalgi ko'rinish
const premiumUsers = {};

Object.keys(obunalar).forEach(function (id) {
    muddatlar[id] = {};
    obunalar[id].forEach(function (o) {
        o.kitoblar.forEach(function (kod) {
            const t = tugashVaqti(o, kod);
            if (isNaN(t)) { console.error("users.js: sana xato, ID " + id); return; }
            // Qayta sotib olsa, eng kech tugaydigan muddat olinadi
            muddatlar[id][kod] = Math.max(t, muddatlar[id][kod] || 0);
        });
    });
    premiumUsers[id] = Object.keys(muddatlar[id]).filter(function (kod) {
        return !AVTO_YOPISH || muddatlar[id][kod] > Date.now();
    });
});

function qolganMatn(tugash, til) {
    const ms = tugash - Date.now();
    const en = til === "en";
    if (ms <= 0) {
        if (AVTO_YOPISH) return en ? "⛔ Subscription expired" : "⛔ Obuna tugadi";
        return en ? "🎁 Bonus period" : "🎁 Bonus hisobdasiz";
    }
    const daqiqa = Math.ceil(ms / 60000);
    const kun = Math.floor(daqiqa / 1440);
    const soat = Math.floor((daqiqa % 1440) / 60);
    const min = daqiqa % 60;
    let qism;
    if (kun > 0) qism = kun + (en ? " d " : " kun ") + soat + (en ? " h" : " soat");
    else if (soat > 0) qism = soat + (en ? " h " : " soat ") + min + (en ? " min" : " daqiqa");
    else qism = min + (en ? " min" : " daqiqa");
    return "⏳ " + qism + (en ? " left" : " qoldi");
}

function yozuvQoy(id, matn, oldiga, keyin) {
    let el = document.getElementById(id);
    if (!el) {
        el = document.createElement("div");
        el.id = id;
        el.style.cssText = "margin:6px 0;text-align:center;font-size:13px;font-weight:bold;color:#f39c12;";
        oldiga.parentNode.insertBefore(el, keyin ? oldiga.nextSibling : oldiga);
    }
    el.textContent = matn;
}

function taymerlarniYangila() {
    const tg = window.Telegram && window.Telegram.WebApp;
    const user = tg && tg.initDataUnsafe && tg.initDataUnsafe.user;
    const meniki = user && muddatlar[String(user.id)];
    if (!meniki) return;
    const til = typeof currentLang !== "undefined" ? currentLang : "uz";

    // Bosh sahifa: har bir sotib olingan kitob tagida
    if (typeof booksData !== "undefined") {
        booksData.forEach(function (book) {
            const btn = document.getElementById("btn-read-" + book.id);
            if (btn && meniki[book.code] && book.status !== "soon") {
                yozuvQoy("taymer-" + book.id, qolganMatn(meniki[book.code], til), btn, true);
            }
        });
    }

    // Mavzular sahifasi: ro'yxat tepasida
    const royxat = document.getElementById("chaptersContainer");
    const kod = new URLSearchParams(window.location.search).get("book");
    if (royxat && meniki[kod]) {
        yozuvQoy("taymer-kitob", qolganMatn(meniki[kod], til), royxat, false);
    }
}

window.addEventListener("load", function () {
    taymerlarniYangila();
    setInterval(taymerlarniYangila, 1000);
});
