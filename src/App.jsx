import { useEffect, useState } from "react";

const WEDDING = new Date("2027-06-13T09:00:00+05:30");
const PHOTOS = ["1-beach-selfie", "2-goa-mural", "3-royal-sofa", "4-waiting-for-rsvp", "5-temple-fiesta"];

const ADDRESS = "35/1, Off Suttur Road, Behind Morarji Desai School, Mosambaynahalli, Varuna Hobli, Mysore, Karnataka - 570010";
const MAP = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Regenta Resort Tropical Village, " + ADDRESS);

const TEXT = {
  en: {
    other: "हिन्दी", lead: "We’re getting married!", names: "Shivangi & Satya",
    when: "Sunday, 13 June 2027 · 9 AM", where: "Regenta Resort Tropical Village, Mysore", map: "Open in Maps",
    units: ["days", "hours", "minutes"], gallery: "Us, only quirkier", form: "Will you join us?",
    name: "Your name", coming: "Are you coming?", yes: "Yes, with joy", no: "Sorry, can’t make it",
    guests: "How many of you?", note: "A note for us (optional)", send: "Send RSVP",
    thanksYes: "Yay! See you in Mysuru", thanksNo: "We’ll miss you", again: "Change my answer",
    phone: "Phone number", dear: "Dear", adults: "Adults", kids: "Children (under 12)", meals: "Meal preference", mealHint: "Say how many prefer these. Everyone else is counted as vegetarian.", veg: "Vegetarian", nonveg: "Non-vegetarian", vegan: "Vegan", jain: "Jain", tooMany: "These add up to more people than are coming.", diet: "Allergies or dietary restrictions (optional)", dietHint: "For example: peanut allergy, no gluten", answered: "You’ve replied already. Send again to change it.", sending: "Sending…", failed: "That didn’t go through. Check your phone number and try again.",
    privacy: "We keep your name, phone number, reply, meal choices and any allergies you tell us, only to plan the wedding, and only the two of us can see them. Open your link again to change your answer. This link is just for you, so please don’t forward it.", photo: "Photo", download: "⬇ Download invitation", details: "Save the date", reply: "Please RSVP below",
    captions: ["Sun, sand and us", "The mural joined the party", "Royalty, for one day", "Still waiting for your RSVP…", "With blessings and elephants"],
  },
  hi: {
    other: "English", lead: "हम शादी कर रहे हैं!", names: "शिवांगी और सत्या",
    when: "रविवार, 13 जून 2027 · सुबह 9 बजे", where: "रीजेंटा रिज़ॉर्ट ट्रॉपिकल विलेज, मैसूरु", map: "नक्शे में देखें",
    units: ["दिन", "घंटे", "मिनट"], gallery: "हम, थोड़े और अनोखे", form: "क्या आप आएँगे?",
    name: "आपका नाम", coming: "क्या आप आ रहे हैं?", yes: "हाँ, खुशी से", no: "माफ़ कीजिए, नहीं आ पाएँगे",
    guests: "आप कितने लोग आएँगे?", note: "हमारे लिए संदेश (वैकल्पिक)", send: "जवाब भेजें",
    thanksYes: "वाह! मैसूरु में मिलते हैं", thanksNo: "आपकी याद आएगी", again: "जवाब बदलें",
    phone: "फ़ोन नंबर", dear: "प्रिय", adults: "बड़े", kids: "बच्चे (12 साल से कम)", meals: "खाने की पसंद", mealHint: "बताएँ कितने लोग इन्हें पसंद करेंगे। बाकी सब शाकाहारी गिने जाएँगे।", veg: "शाकाहारी", nonveg: "मांसाहारी", vegan: "वीगन", jain: "जैन", tooMany: "यह संख्या आने वाले लोगों से ज़्यादा है।", diet: "एलर्जी या खाने से जुड़ा परहेज़ (वैकल्पिक)", dietHint: "जैसे: मूंगफली से एलर्जी, ग्लूटेन नहीं", answered: "आप जवाब दे चुके हैं। बदलने के लिए दोबारा भेजें।", sending: "भेजा जा रहा है…", failed: "जवाब नहीं पहुँचा। अपना फ़ोन नंबर जाँचकर फिर कोशिश करें।",
    privacy: "आपका नाम, फ़ोन नंबर, जवाब, खाने की पसंद और बताई गई एलर्जी सिर्फ़ शादी की तैयारी के लिए रखे जाते हैं, और इन्हें केवल हम दोनों देख सकते हैं। जवाब बदलने के लिए अपना लिंक दोबारा खोलें। यह लिंक सिर्फ़ आपके लिए है, कृपया इसे आगे न भेजें।", photo: "तस्वीर", download: "⬇ निमंत्रण डाउनलोड करें", details: "तारीख़ याद रखें", reply: "कृपया नीचे जवाब दें",
    captions: ["धूप, रेत और हम", "दीवार भी जश्न में शामिल", "एक दिन के राजा-रानी", "आपके जवाब का इंतज़ार…", "आशीर्वाद और हाथी"],
  },
};

function timeLeft() {
  const minutes = Math.max(0, Math.floor((WEDDING - Date.now()) / 60000));
  return [Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60];
}

// taken from the pictures: saree crimson, marigold, haldi yellow, sunset peach
const COLOURS = ["var(--main)", "var(--accent)", "var(--gold)", "var(--warm)"];

function Petals({ count, burst }) {
  return (
    <div className={burst ? "petals burst" : "petals"} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: COLOURS[i % COLOURS.length], animationDelay: `${(i % 11) * (burst ? 0.08 : 0.9)}s`, animationDuration: `${(burst ? 2 : 8) + (i % 5) * (burst ? 0.3 : 1.4)}s` }} />
      ))}
    </div>
  );
}

function Bunting() {
  return (
    <div className="bunting" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ background: COLOURS[i % COLOURS.length] }} />)}
    </div>
  );
}

function Countdown({ units }) {
  const [left, setLeft] = useState(timeLeft);
  useEffect(() => {
    const timer = setInterval(() => setLeft(timeLeft()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="countdown">
      {left.map((value, i) => (
        <div key={units[i]}><strong>{value}</strong><span>{units[i]}</span></div>
      ))}
    </div>
  );
}

function Carousel({ slides, label, delay }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [startX, setStartX] = useState(null);
  const move = (step) => setAt((i) => (i + step + slides.length) % slides.length);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setTimeout(() => move(1), delay);
    return () => clearTimeout(timer);
  }, [at, paused, delay]);

  return (
    <div className="carousel" role="group" aria-roledescription="carousel" aria-label={label}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onTouchStart={(e) => setStartX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
      }}>
      <div className="window">
        <div className="track" style={{ transform: `translateX(-${at * 100}%)` }}>
          {slides.map((slide, i) => <div className="slide" key={i} aria-hidden={i !== at} ref={(el) => el?.toggleAttribute("inert", i !== at)}>{slide}</div>)}
        </div>
      </div>
      <button type="button" className="arrow prev" aria-label="Previous" onClick={() => move(-1)}>‹</button>
      <button type="button" className="arrow next" aria-label="Next" onClick={() => move(1)}>›</button>
      <div className="dots">
        {slides.map((_, i) => <button type="button" key={i} className={i === at ? "on" : ""} aria-label={`${label} ${i + 1}`} onClick={() => setAt(i)} />)}
      </div>
    </div>
  );
}

function Gallery({ t }) {
  const photos = PHOTOS.map((photo, i) => (
    <figure>
      <img src={`./${photo}.jpg`} alt={`${t.photo} ${i + 1}`} />
      <figcaption>{t.captions[i]}</figcaption>
      <a className="outline download" href={`./cards/${photo}.jpg`} download={`Shivangi-Satya-invitation-${i + 1}.jpg`}>{t.download}</a>
    </figure>
  ));
  const details = [["🎉", t.when], ["📍", t.where], ["💌", t.reply]].map(([icon, line]) => (
    <div className="detail"><span aria-hidden="true">{icon}</span><p>{line}</p></div>
  ));
  return (
    <>
      <section>
        <h2>{t.gallery}</h2>
        <Carousel slides={photos} label={t.photo} delay={4000} />
      </section>
      <section>
        <h2>{t.details}</h2>
        <Carousel slides={details} label={t.details} delay={5000} />
      </section>
    </>
  );
}

function RsvpForm({ t }) {
  const [form, setForm] = useState({ name: "", phone: "", coming: "yes", adults: 1, kids: 0, nonveg: 0, vegan: 0, jain: 0, diet: "", note: "" });
  const [sent, setSent] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [invite, setInvite] = useState(null);

  useEffect(() => {
    fetch("/api/rsvp").then((res) => (res.ok ? res.json() : null)).then((data) => {
      if (!data) return;
      setInvite(data);
      const earlier = data.reply;
      if (earlier) setForm((f) => ({ ...f, name: earlier.name, ...earlier, coming: earlier.coming ? "yes" : "no", adults: earlier.adults || 1 }));
    }).catch(() => {});
  }, []);

  const vegetarians = Number(form.adults) + Number(form.kids) - Number(form.nonveg) - Number(form.vegan) - Number(form.jain);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch("/api/rsvp", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
      if (!res.ok || !(await res.json()).ok) throw new Error(String(res.status));
      setSent(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <section className="card thanks">
        {form.coming === "yes" && <Petals count={90} burst />}
        <h2>{form.coming === "yes" ? t.thanksYes : t.thanksNo}, {form.name}!</h2>
        <button type="button" className="outline" onClick={() => setSent(false)}>{t.again}</button>
      </section>
    );
  }
  return (
    <section className="card">
      <h2>{t.form}</h2>
      {invite && <p className="dear">{t.dear} {invite.label}</p>}
      {invite?.reply && <p className="small">{t.answered}</p>}
      <form onSubmit={submit}>
        <label>{t.name}<input required pattern=".*\S.*" value={form.name} maxLength="80" onChange={set("name")} /></label>
        <label>{t.phone}<input type="tel" required autoComplete="tel" maxLength="20" value={form.phone} onChange={set("phone")} /></label>
        <fieldset>
          <legend>{t.coming}</legend>
          {["yes", "no"].map((answer) => (
            <label key={answer} className="choice">
              <input type="radio" name="coming" value={answer} checked={form.coming === answer} onChange={set("coming")} />
              {t[answer]}
            </label>
          ))}
        </fieldset>
        {form.coming === "yes" && (
          <>
            <div className="counts">
              <label>{t.adults}<input type="number" inputMode="numeric" min="1" max="99" required value={form.adults} onChange={set("adults")} /></label>
              <label>{t.kids}<input type="number" inputMode="numeric" min="0" max="99" value={form.kids} onChange={set("kids")} /></label>
            </div>
            <fieldset>
              <legend>{t.meals}</legend>
              <p className="hint">{t.mealHint}</p>
              <div className="counts">
                {["nonveg", "vegan", "jain"].map((meal) => (
                  <label key={meal}>{t[meal]}<input type="number" inputMode="numeric" min="0" max="99" value={form[meal]} onChange={set(meal)} /></label>
                ))}
              </div>
              <p className="hint" role="status">{vegetarians < 0 ? <span className="error">{t.tooMany}</span> : `${t.veg}: ${vegetarians}`}</p>
            </fieldset>
            <label>{t.diet}<textarea rows="2" maxLength="500" placeholder={t.dietHint} value={form.diet} onChange={set("diet")} /></label>
          </>
        )}
        <label>{t.note}<textarea rows="3" maxLength="500" value={form.note} onChange={set("note")} /></label>
        <button type="submit" disabled={busy || (form.coming === "yes" && vegetarians < 0)}>{busy ? t.sending : t.send}</button>
        {failed && <p className="error" role="alert">{t.failed}</p>}
        <p className="small">{t.privacy}</p>
      </form>
    </section>
  );
}

export default function App() {
  const [lang, setLang] = useState("en");
  const t = TEXT[lang];
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <>
      <Petals count={24} />
      <header>
        <Bunting />
        <button type="button" className="outline lang" onClick={() => setLang(lang === "en" ? "hi" : "en")}>{t.other}</button>
        <p className="lead">✿ {t.lead} ✿</p>
        <h1>{t.names}</h1>
        <p>{t.when}</p>
        <p>{t.where} · <a href={MAP} target="_blank" rel="noreferrer">{t.map}</a></p>
        <p className="address">{ADDRESS}</p>
        <Countdown units={t.units} />
      </header>
      <main>
        <Gallery t={t} />
        <RsvpForm t={t} />
      </main>
      <footer>❤ {t.names} ❤</footer>
    </>
  );
}
