import { nextNewMoon } from "@utils/moon";
import {
  ACCENT_NAMES,
  FONTS,
  HEIGHT,
  POSITIONS,
  SAFE,
  SCHEME_NAMES,
  WIDTH,
  accentOf,
  accentsFor,
  render,
  setLogo,
  type AccentId,
  type Box,
  type Content,
  type Format,
  type Photo,
  type Position,
  type SchemeId,
  type TemplateId,
} from "./render";
import logo from "./logo.svg?raw";

type PhotoData = {
  id: string;
  label: string;
  credit: string;
  focus: { x: number; y: number };
  full: string;
  thumb: string;
};
type Guide = {
  photo: string;
  name: string;
  location: string;
  languages: string;
};
type Field = "headline" | "date" | "name" | "location" | "languages" | "label" | "body" | "cta" | "url";
type State = Content & { photo: string };

const root = document.querySelector<HTMLElement>("#studio") as HTMLElement;
const $ = <T extends HTMLElement>(selector: string) =>
  root.querySelector<T>(selector) as T;
const { photos, guides }: { photos: PhotoData[]; guides: Guide[] } = JSON.parse(
  $("#studio-data").textContent ?? "{}"
);

const base: State = {
  label: "",
  headline: "",
  body: "",
  date: "",
  cta: "Find your guide",
  url: "nightskyguidesireland.ie",
  name: "",
  location: "",
  languages: "",
  scheme: "night",
  accent: "",
  position: "top",
  shade: 0,
  logo: true,
  x: 50,
  y: 50,
  zoom: 100,
  photo: "",
};

const withPhoto = (id: string) => {
  const photo = photos.find(p => p.id === id);
  return photo ? { photo: id, ...photo.focus, zoom: 100 } : {};
};

const newMoon = nextNewMoon(new Date()).toLocaleDateString("en-IE", {
  day: "numeric",
  month: "long",
  timeZone: "Europe/Dublin",
});

// Starting texts come from the brand guide
const states: Record<TemplateId, State> = {
  place: {
    ...base,
    headline: "Kerry after\ndark.",
    label: "Rossbeigh Beach",
    ...withPhoto("hero"),
  },
  guide: {
    ...base,
    label: "Meet your guide",
    scheme: "night700",
    ...guides[0],
    ...withPhoto(guides[0]?.photo),
  },
  question: {
    ...base,
    label: "Field notes / 01",
    headline: "Do I need\na telescope?",
    body: "No. On a clear night, you can spot the Plough with the naked eye.",
    scheme: "aurora",
  },
  tip: {
    ...base,
    label: "Field notes / 02",
    headline: "Wrap up\nwarm.",
    body: "Bring a hat and a windproof jacket.",
    ...withPhoto("reserve"),
  },
  invite: {
    ...base,
    headline: "Where are\nyou staying?",
    body: "Find a local guide and ask about your dates.",
    scheme: "night700",
  },
  date: {
    ...base,
    label: "Dates for your diary",
    date: newMoon,
    headline: "New moon",
    body: "With no moonlight, faint stars are easier to see on a clear night.",
  },
};

const FIELDS: Record<TemplateId, Field[]> = {
  place: ["headline", "label"],
  guide: ["name", "location", "languages", "label"],
  question: ["headline", "body", "label"],
  tip: ["headline", "body", "label"],
  invite: ["headline", "body", "cta", "url"],
  date: ["date", "headline", "body", "label"],
};
const HAS_PHOTO: TemplateId[] = ["place", "guide", "tip"];

let format: Format = "post";
let template: TemplateId = "place";
let box: Box | undefined;

const preview = $<HTMLCanvasElement>("#preview");
const state = () => states[template];

/* Photos: loaded once, the large copy only when a photo is really used */
const cache = new Map<string, Promise<Photo>>();
const uploads = new Map<string, string>();
const load = (url: string) => {
  let entry = cache.get(url);
  if (!entry) {
    entry = new Promise<Photo>((resolve, reject) => {
      const img = new Image();
      img.onload = () =>
        resolve({
          source: img,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      img.onerror = () => {
        cache.delete(url);
        reject(new Error("Photo could not be loaded"));
      };
      img.src = url;
    });
    cache.set(url, entry);
  }
  return entry;
};
const photoFor = (id: string, size: "full" | "thumb") => {
  const upload = uploads.get(id);
  if (upload) return load(upload);
  const photo = photos.find(p => p.id === id);
  return photo ? load(photo[size]) : Promise.resolve(null);
};

const fontsReady = (text: string) =>
  Promise.all(FONTS.map(font => document.fonts.load(font, text || "A"))).catch(
    () => undefined
  );

let run = 0;
const largeReady = new Set<string>();
const status = $("#status");
const draw = async () => {
  const current = ++run;
  const s = state();
  const hasPhoto = HAS_PHOTO.includes(template);
  const paint = (photo: Photo | null, isFinal = true) => {
    const result = render(preview, template, format, s, photo, 1);
    box = result.photo;
    preview.classList.toggle("is-draggable", Boolean(box));
    const sticker = $("#sticker");
    sticker.hidden = !result.sticker;
    if (result.sticker) {
      const { x, y, w, h } = result.sticker;
      const H = HEIGHT[format];
      sticker.style.cssText = `left:${(x / WIDTH) * 100}%;top:${(y / H) * 100}%;width:${(w / WIDTH) * 100}%;height:${(h / H) * 100}%`;
    }
    const notes = [...result.warnings];
    if (photo && box && isFinal) {
      const k = Math.max(box.w / photo.width, box.h / photo.height);
      if ((k * s.zoom) / 100 > 1.5) {
        notes.push("This photo is quite small and may look soft. Use a larger one if you can.");
      }
    }
    $("#warnings").textContent = notes.join(" ");
  };
  await fontsReady(Object.values(s).join(""));
  if (!hasPhoto) {
    if (current === run) paint(null);
    return;
  }
  try {
    const small = await photoFor(s.photo, "thumb");
    // Show something at once while the large photo is on its way
    if (current === run && !largeReady.has(s.photo)) paint(small, false);
    const large = await photoFor(s.photo, "full");
    largeReady.add(s.photo);
    if (current === run) paint(large);
  } catch {
    if (current === run) {
      paint(null);
      $("#warnings").textContent =
        "This photo could not be loaded. Please choose another one.";
    }
  }
};

const thumbs = [...root.querySelectorAll<HTMLButtonElement>("[data-template]")];
const drawThumb = async (button: HTMLButtonElement) => {
  const id = button.dataset.template as TemplateId;
  const s = states[id];
  const at = format;
  await fontsReady(Object.values(s).join(""));
  const photo = HAS_PHOTO.includes(id)
    ? await photoFor(s.photo, "thumb").catch(() => null)
    : null;
  if (at !== format) return;
  render(button.querySelector("canvas") as HTMLCanvasElement, id, format, s, photo, 0.25);
};

let timer = 0;
const refresh = () => {
  draw();
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    const button = thumbs.find(b => b.dataset.template === template);
    if (button) drawThumb(button);
  }, 250);
};

/* Form */
const press = (buttons: Iterable<HTMLElement>, active: (b: HTMLElement) => boolean) =>
  [...buttons].forEach(b => b.setAttribute("aria-pressed", String(active(b))));

const textFields = [...root.querySelectorAll<HTMLElement>("[data-field]")];
const inputOf = (el: HTMLElement) =>
  el.querySelector("input, textarea") as HTMLInputElement | HTMLTextAreaElement;

const syncPosition = () => {
  (["x", "y", "zoom", "shade"] as const).forEach(key => {
    $<HTMLInputElement>(`#range-${key}`).value = String(state()[key]);
  });
};

const showCredit = () => {
  const photo = photos.find(p => p.id === state().photo);
  const credit = $("#credit");
  const show = HAS_PHOTO.includes(template) && Boolean(photo?.credit);
  credit.hidden = !show;
  credit.textContent = show
    ? `Add this to your caption: Photo © ${photo?.credit}`
    : "";
};

const syncForm = () => {
  const s = state();
  const fields = FIELDS[template].filter(
    // Stories use Instagram's own link sticker instead
    f => !(format === "story" && (f === "cta" || f === "url"))
  );
  textFields.forEach(el => {
    const key = el.dataset.field as Field;
    el.hidden = !fields.includes(key);
    el.style.order = String(fields.indexOf(key));
    inputOf(el).value = s[key];
  });
  $("#guide-field").hidden = template !== "guide";
  $("#photo-fields").hidden = !HAS_PHOTO.includes(template);
  $("#shade-field").hidden = template !== "place";
  $("#scheme-field").hidden = template === "place";
  $("#story-note").hidden = format !== "story";
  $("#sticker-note").hidden = !(format === "story" && template === "invite");
  $("#guide-note").hidden = template !== "guide";
  $<HTMLInputElement>("#show-logo").checked = s.logo;
  $<HTMLSelectElement>("#guide-select").value = String(
    guides.findIndex(g => g.photo === s.photo && g.name === s.name)
  );
  press(root.querySelectorAll<HTMLElement>("[data-scheme]"), b => b.dataset.scheme === s.scheme);
  press(root.querySelectorAll<HTMLElement>("[data-photo]"), b => b.dataset.photo === s.photo);
  const accents = accentsFor(template, s.scheme);
  root.querySelectorAll<HTMLElement>("[data-accent]").forEach(b => {
    b.hidden = !accents.includes(b.dataset.accent as AccentId);
  });
  press(
    root.querySelectorAll<HTMLElement>("[data-accent]"),
    b => b.dataset.accent === accentOf(template, s)
  );
  const positions = POSITIONS[template] ?? [];
  $("#position-field").hidden = !positions.length;
  root.querySelectorAll<HTMLElement>("[data-position]").forEach(b => {
    b.hidden = !positions.includes(b.dataset.position as Position);
  });
  press(
    root.querySelectorAll<HTMLElement>("[data-position]"),
    b => b.dataset.position === s.position
  );
  syncPosition();
  showCredit();
};

const syncFormat = () => {
  press(root.querySelectorAll<HTMLElement>("[data-format]"), b => b.dataset.format === format);
  root.dataset.format = format;
  const H = HEIGHT[format];
  preview.style.aspectRatio = `${WIDTH} / ${H}`;
  $("#safe-top").style.height = `${(SAFE.top / H) * 100}%`;
  $("#safe-bottom").style.height = `${(SAFE.bottom / H) * 100}%`;
  root.querySelectorAll<HTMLOptionElement>("#size option").forEach(o => {
    const k = Number(o.value);
    o.textContent = `${o.dataset.name}: ${WIDTH * k} × ${H * k} px`;
  });
  thumbs.forEach(drawThumb);
};

const selectTemplate = (id: TemplateId) => {
  template = id;
  press(thumbs, b => b.dataset.template === id);
  syncForm();
  draw();
};

const setPhoto = (id: string, focus = { x: 50, y: 50 }) => {
  Object.assign(state(), { photo: id, ...focus, zoom: 100 });
  syncForm();
  refresh();
};

root.querySelectorAll<HTMLElement>("[data-format]").forEach(button =>
  button.addEventListener("click", () => {
    format = button.dataset.format as Format;
    syncFormat();
    syncForm();
    draw();
  })
);
thumbs.forEach(button =>
  button.addEventListener("click", () =>
    selectTemplate(button.dataset.template as TemplateId)
  )
);
textFields.forEach(el =>
  inputOf(el).addEventListener("input", event => {
    state()[el.dataset.field as Field] = (event.target as HTMLInputElement).value;
    refresh();
  })
);
root.querySelectorAll<HTMLElement>("[data-scheme]").forEach(button =>
  button.addEventListener("click", () => {
    state().scheme = button.dataset.scheme as SchemeId;
    syncForm();
    refresh();
  })
);
root.querySelectorAll<HTMLElement>("[data-accent]").forEach(button =>
  button.addEventListener("click", () => {
    state().accent = button.dataset.accent as AccentId;
    syncForm();
    refresh();
  })
);
root.querySelectorAll<HTMLElement>("[data-position]").forEach(button =>
  button.addEventListener("click", () => {
    state().position = button.dataset.position as Position;
    syncForm();
    refresh();
  })
);
root.querySelectorAll<HTMLElement>("[data-photo]").forEach(button =>
  button.addEventListener("click", () =>
    setPhoto(
      button.dataset.photo as string,
      photos.find(p => p.id === button.dataset.photo)?.focus
    )
  )
);
$<HTMLSelectElement>("#guide-select").addEventListener("change", event => {
  const guide = guides[Number((event.target as HTMLSelectElement).value)];
  if (!guide) return;
  Object.assign(state(), guide);
  setPhoto(guide.photo, photos.find(p => p.id === guide.photo)?.focus);
});
$("#show-logo").addEventListener("change", event => {
  state().logo = (event.target as HTMLInputElement).checked;
  refresh();
});
$("#show-safe").addEventListener("change", event => {
  root.classList.toggle("show-safe", (event.target as HTMLInputElement).checked);
});
(["x", "y", "zoom", "shade"] as const).forEach(key =>
  $(`#range-${key}`).addEventListener("input", event => {
    state()[key] = Number((event.target as HTMLInputElement).value);
    refresh();
  })
);

/* Own photos stay in the browser, nothing is uploaded */
const upload = $<HTMLInputElement>("#upload");
upload.addEventListener("change", async () => {
  const file = upload.files?.[0];
  upload.value = "";
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    await load(url);
  } catch {
    URL.revokeObjectURL(url);
    $("#warnings").textContent =
      "This file can't be opened here. Please save the photo as JPG or PNG first.";
    return;
  }
  const id = `upload-${uploads.size + 1}`;
  uploads.set(id, url);
  setPhoto(id);
});

/* Drag the photo inside the preview */
let drag: { x: number; y: number; fx: number; fy: number; w: number; h: number } | null = null;
preview.addEventListener("pointerdown", async event => {
  if (!box) return;
  const area = box;
  const k = WIDTH / preview.clientWidth;
  if (event.offsetY * k < area.y || event.offsetY * k > area.y + area.h) return;
  const { pointerId, clientX, clientY } = event;
  const photo = await photoFor(state().photo, "thumb").catch(() => null);
  if (!photo) return;
  const cover =
    Math.max(area.w / photo.width, area.h / photo.height) * (state().zoom / 100);
  drag = {
    x: clientX,
    y: clientY,
    fx: state().x,
    fy: state().y,
    w: (photo.width * cover - area.w) / k,
    h: (photo.height * cover - area.h) / k,
  };
  try {
    preview.setPointerCapture(pointerId);
  } catch {
    drag = null; // already released
  }
});
preview.addEventListener("pointermove", event => {
  if (!drag) return;
  const move = (from: number, delta: number, spare: number) =>
    spare > 1 ? Math.min(100, Math.max(0, from - (delta / spare) * 100)) : from;
  state().x = move(drag.fx, event.clientX - drag.x, drag.w);
  state().y = move(drag.fy, event.clientY - drag.y, drag.h);
  syncPosition();
  refresh();
});
["pointerup", "pointercancel"].forEach(type =>
  preview.addEventListener(type, () => {
    drag = null;
  })
);

/* Export */
const createFile = async () => {
  const s = { ...state() };
  const [id, as] = [template, format];
  const scale = Number($<HTMLSelectElement>("#size").value);
  await fontsReady(Object.values(s).join(""));
  const photo = HAS_PHOTO.includes(id) ? await photoFor(s.photo, "full") : null;
  const canvas = document.createElement("canvas");
  render(canvas, id, as, s, photo, scale);
  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(resolve, "image/png")
  );
  if (!blob) throw new Error("PNG could not be created");
  const words = (id === "guide" ? s.name : s.headline)
    .normalize("NFD")
    .toLowerCase()
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const name = ["nsg", as, words || id, `${canvas.width}x${canvas.height}`].join("-");
  return new File([blob], `${name}.png`, { type: "image/png" });
};

const exportWith = async (button: HTMLButtonElement, use: (file: File) => unknown) => {
  button.disabled = true;
  status.textContent = "Creating your PNG …";
  try {
    const file = await createFile();
    await use(file);
    status.textContent = `Done: ${file.name}`;
  } catch (error) {
    status.textContent =
      (error as Error).name === "AbortError"
        ? ""
        : "That didn't work. Please try again or choose another photo.";
  }
  button.disabled = false;
};

const download = $<HTMLButtonElement>("#download");
download.addEventListener("click", () =>
  exportWith(download, file => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  })
);

/* Phones: hand the image straight to Instagram or the photo library */
const share = $<HTMLButtonElement>("#share");
const probe = new File([""], "probe.png", { type: "image/png" });
if (
  window.matchMedia("(pointer: coarse)").matches &&
  navigator.canShare?.({ files: [probe] })
) {
  share.hidden = false;
  share.addEventListener("click", () =>
    exportWith(share, file => navigator.share({ files: [file] }))
  );
}

root.querySelectorAll<HTMLElement>("[data-scheme]").forEach(b => {
  const [name, color] = SCHEME_NAMES[b.dataset.scheme as SchemeId];
  b.style.setProperty("--swatch", color);
  b.append(name);
});

root.querySelectorAll<HTMLElement>("[data-accent]").forEach(b => {
  const [name, color] = ACCENT_NAMES[b.dataset.accent as AccentId];
  b.style.setProperty("--swatch", color);
  b.append(name);
});

setLogo(logo);
syncFormat();
selectTemplate("place");
