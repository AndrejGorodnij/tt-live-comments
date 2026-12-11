"use strict";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ---------- посилання на інсталятор ---------- */

// На GitHub Pages посилання визначається саме: останній реліз цього ж репозиторію.
// Якщо інсталятор лежить деінде (або сайт на власному домені), впиши пряме посилання в CUSTOM_URL.
const CUSTOM_URL = "https://github.com/AndrejGorodnij/tt-live-comments/releases/latest/download/TT-Live-Comments-setup.exe";
const FILE_NAME = "TT-Live-Comments-setup.exe";

function releaseUrl() {
  const host = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
  if (!host) return "";
  const repo = location.pathname.split("/")[1] || location.hostname;
  return `https://github.com/${host[1]}/${repo}/releases/latest/download/${FILE_NAME}`;
}

const DOWNLOAD_URL = CUSTOM_URL || releaseUrl();
for (const link of $$("a.download")) if (DOWNLOAD_URL) link.href = DOWNLOAD_URL;
// Скрипт спільний для головної й сторінок довідки, тож блоки головної можуть бути відсутні.
if ($("#soon")) $("#soon").hidden = !!DOWNLOAD_URL;

/* ---------- версія біля кнопок завантаження ---------- */

// Береться з останнього релізу на GitHub при кожному відкритті сторінки, тож після нового релізу
// підпис оновлюється сам. Якщо GitHub недоступний, підпис просто не показується.
const REPO = "AndrejGorodnij/tt-live-comments";

// Лічильник завантажень показуємо лише від цього числа: маленьке число відлякує більше, ніж його відсутність.
const DOWNLOADS_MIN = 100;

function downloadsLabel(n) {
  const tens = n % 100, ones = n % 10;
  const word = ones === 1 && tens !== 11 ? "завантаження"
    : ones >= 2 && ones <= 4 && (tens < 12 || tens > 14) ? "завантаження" : "завантажень";
  return `${n.toLocaleString("uk-UA")} ${word}`;
}

async function showVersion() {
  try {
    // Один запит на всі релізи: звідси і остання версія, і сума завантажень інсталятора за всі версії.
    const response = await fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100`, {
      headers: { Accept: "application/vnd.github+json" },
      priority: "low",
    });
    if (!response.ok) return;
    const releases = (await response.json()).filter((r) => !r.draft && !r.prerelease);
    const release = releases[0];
    if (!release) return;
    const version = String(release.tag_name || "").replace(/^v/i, "");
    if (!version) return;
    const date = new Date(release.published_at).toLocaleDateString("uk-UA", { day: "numeric", month: "long", year: "numeric" }).replace(/\s*р\.$/, "");
    const asset = (release.assets || []).find((a) => a.name === FILE_NAME);
    const size = asset ? ` · ${Math.round(asset.size / 1048576)} МБ` : "";
    const total = releases.flatMap((r) => r.assets || [])
      .filter((a) => a.name === FILE_NAME)
      .reduce((sum, a) => sum + (a.download_count || 0), 0);
    const downloads = total >= DOWNLOADS_MIN ? ` · ${downloadsLabel(total)}` : "";
    for (const label of $$(".version")) {
      label.textContent = "";
      const link = Object.assign(document.createElement("a"), { href: release.html_url, textContent: `Версія ${version}`, rel: "noopener" });
      label.append(link, ` · ${date}${size}${downloads}`);
      label.hidden = false;
    }
  } catch {
    /* без мережі підпис не потрібен */
  }
}
// Підпис уже вписано в сторінку під час публікації (publish_site.ps1). Тут лише фонова перевірка,
// чи не вийшов новіший реліз: з низьким пріоритетом і коли браузер вільний, щоб не гальмувати показ.
const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
addEventListener("load", () => later(showVersion), { once: true });

/* ---------- живе демо на першому екрані ---------- */

// Вигадані коментарі: так виглядає стрічка під час ефіру.
const DEMO = [
  { nick: "Олена", text: "Привіт! Дуже гарний стрім сьогодні", h: 330 },
  { nick: "Тарас", text: "Яка гра наступна?", h: 200 },
  { nick: "Андрій", text: "!bonus", h: 40, skip: "команда" },
  { nick: "Софія", text: "Передай вітання зі Львова", h: 280 },
  { nick: "Максим", text: "подарунок Rose", spoken: "Максим, дякую за трояндочку!", h: 15 },
  { nick: "Ірина", text: "Дивлюсь уже годину і не можу відірватись", h: 160 },
  { nick: "Богдан", text: "нова підписка", spoken: "Богдан, дякую за підписку!", h: 100 },
  { nick: "Наталка", text: "Коли наступна трансляція?", h: 250 },
];

function demoRow(c) {
  const li = document.createElement("li");
  const ava = Object.assign(document.createElement("span"), { className: "ava", textContent: c.nick[0] });
  ava.style.setProperty("--h", c.h);
  const body = document.createElement("div");
  body.append(Object.assign(document.createElement("div"), { className: "who", textContent: c.nick }),
              Object.assign(document.createElement("div"), { className: "what", textContent: c.text }));
  const tag = Object.assign(document.createElement("span"), { className: "tag" });
  li.append(ava, body, tag);
  return { li, tag };
}

function startDemo() {
  const feed = $("#demo-feed");
  let i = 0;
  let previous = null;
  const step = () => {
    const c = DEMO[i % DEMO.length];
    const row = demoRow(c);
    if (previous) Object.assign(previous.tag, { className: "tag", textContent: "озвучено" });
    if (c.skip) {
      Object.assign(row.tag, { className: "tag skip", textContent: c.skip });
      previous = null;
    } else {
      Object.assign(row.tag, { className: "tag live", textContent: "звучить" });
      $("#demo-who").textContent = `${c.nick} · зараз звучить`;
      $("#demo-text").textContent = c.spoken || c.text;
      previous = row;
    }
    feed.append(row.li);
    while (feed.children.length > 6) feed.firstElementChild.remove();
    i++;
  };
  for (let k = 0; k < 4; k++) step();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(step, 2600);
}

const wave = $("#demo-wave");
if (wave) {
for (let i = 0; i < 48; i++) {
  const bar = document.createElement("i");
  const envelope = Math.sin((Math.PI * (i + 1)) / 49);
  bar.style.setProperty("--peak", Math.round(6 + envelope * (14 + ((i * 17) % 23))) + "px");
  bar.style.setProperty("--d", 0.35 + ((i * 7) % 11) / 24 + "s");
  bar.style.setProperty("--delay", -((i * 13) % 17) / 15 + "s");
  wave.append(bar);
}
startDemo();
}

/* ---------- тур по програмі ---------- */

// Картинка вкладки з тим самим srcset і sizes, що й у розмітці: браузер сам вибере 900 чи 1760 px.
function shotImage(tab) {
  const image = new Image();
  image.sizes = $("#tour-img").sizes;
  image.srcset = tab.dataset.srcset;
  image.src = tab.dataset.srcset.split(" ")[0];
  return image;
}

const tabs = $$(".tour-tabs button");
for (const tab of tabs) {
  tab.addEventListener("click", () => {
    for (const t of tabs) {
      t.setAttribute("aria-selected", t === tab);
      t.tabIndex = t === tab ? 0 : -1;
    }
    $("#tour-panel").setAttribute("aria-labelledby", tab.id);
    const img = $("#tour-img");
    img.classList.add("fading");
    const next = shotImage(tab);
    next.decode().catch(() => {}).finally(() => {
      img.sizes = next.sizes;
      img.srcset = next.srcset;
      img.src = next.src;
      img.alt = `Знімок програми: ${tab.textContent}`;
      $("#tour-text").textContent = tab.dataset.text;
      img.classList.remove("fading");
    });
  });
  // Стрілки ←/→ (і ↑/↓ на ПК) перемикають вкладки, як у звичайному списку вкладок.
  tab.addEventListener("keydown", (e) => {
    const shift = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!shift) return;
    e.preventDefault();
    const target = tabs[(tabs.indexOf(tab) + shift + tabs.length) % tabs.length];
    target.focus();
    target.click();
  });
}
// Решту знімків підвантажуємо, лише коли людина тягнеться до вкладок: так перемикання миттєве,
// а ті, хто вкладки не відкриває, не завантажують зайвих ~100 КБ.
$(".tour-tabs")?.addEventListener("pointerenter", () => tabs.forEach(shotImage), { once: true });
$(".tour-tabs")?.addEventListener("focusin", () => tabs.forEach(shotImage), { once: true });

/* ---------- відгук ---------- */

// Ключ Web3Forms публічний за задумом сервісу: ним можна лише надіслати лист власнику.
const FEEDBACK_KEY = "5569742c-34c4-490f-9f0b-4f4423c28f8e";

$("#feedback-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const status = $("#feedback-status");
  const message = form.message.value.trim();
  const contact = form.contact.value.trim();
  if (!message) {
    status.className = "fine bad";
    status.textContent = "Напиши хоч кілька слів.";
    form.message.focus();
    return;
  }
  const payload = {
    access_key: FEEDBACK_KEY,
    subject: "Відгук про TT Live Comments (із сайту)",
    from_name: "TT Live Comments: сайт",
    message: contact ? `${message}\n\nКонтакт: ${contact}` : message,
  };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) payload.replyto = contact;
  const button = $("#feedback-send");
  button.disabled = true;
  status.className = "fine";
  status.textContent = "Надсилаю…";
  try {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.body?.message || result.message || `HTTP ${response.status}`);
    form.reset();
    status.className = "fine ok";
    status.textContent = "Дякую! Відгук надіслано.";
  } catch (error) {
    status.className = "fine bad";
    status.textContent = error instanceof TypeError
      ? "Не вдалося надіслати: перевір з'єднання з інтернетом."
      : `Не вдалося надіслати (${error.message}). Спробуй ще раз пізніше.`;
  } finally {
    button.disabled = false;
  }
});

// Відео YouTube вантажиться лише після кліку: без сторонніх запитів і зайвої ваги на старті.
document.querySelectorAll(".video-play").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1&rel=0`;
    frame.title = "TT Live Comments за 1 хвилину";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    link.replaceWith(frame);
  });
});
