"use strict";

// Un groupe par famille pour naviguer dans les longues listes de composants.
function models(prefix, list) {
  return list.split(" ").map((model) => prefix + model.replaceAll("_", " "));
}

const components = {
  gpu: {
    "NVIDIA · RTX 50": models("RTX ", "5090 5080 5070_Ti 5070 5060_Ti 5060 5050"),
    "NVIDIA · RTX 40": models("RTX ", "4090 4080_SUPER 4080 4070_Ti_SUPER 4070_Ti 4070_SUPER 4070 4060_Ti 4060"),
    "NVIDIA · RTX 30": models("RTX ", "3090_Ti 3090 3080_Ti 3080 3070_Ti 3070 3060_Ti 3060 3050"),
    "NVIDIA · RTX 20": models("RTX ", "2080_Ti 2080_SUPER 2080 2070_SUPER 2070 2060_SUPER 2060"),
    "NVIDIA · GTX": models(
      "GTX ",
      "1660_Ti 1660_SUPER 1660 1650_SUPER 1650 1080_Ti 1080 1070_Ti 1070 1060 1050_Ti 1050 980_Ti 980 970 960"
    ),
    "AMD · Radeon RX 9000": models("Radeon RX ", "9070_XT 9070 9060_XT"),
    "AMD · Radeon RX 7000": models("Radeon RX ", "7900_XTX 7900_XT 7900_GRE 7800_XT 7700_XT 7600_XT 7600"),
    "AMD · Radeon RX 6000": models(
      "Radeon RX ",
      "6950_XT 6900_XT 6800_XT 6800 6750_XT 6700_XT 6700 6650_XT 6600_XT 6600 6500_XT 6400"
    ),
    "AMD · Autres Radeon": models("Radeon RX ", "5700_XT 5700 5600_XT 5500_XT 590 580 570 480 470"),
    "Intel · Arc": models("Arc ", "B580 B570 A770 A750 A580 A380 A310"),
    "Graphiques intégrés": [
      "Radeon 890M",
      "Radeon 880M",
      "Radeon 780M",
      "Radeon 760M",
      "Radeon 680M",
      "Intel Iris Xe",
      "Intel UHD 770",
      "Intel UHD 730",
      "Intel UHD 630",
    ],
    "PC portables": models(
      "RTX ",
      "5090 5080 5070_Ti 5070 5060 5050 4090 4080 4070 4060 4050 3080_Ti 3080 3070_Ti 3070 3060 3050_Ti 3050"
    ).map((x) => x + " Laptop"),
  },
  cpu: {
    "AMD · Ryzen 9": models(
      "Ryzen 9 ",
      "9950X3D 9950X 9900X3D 9900X 7950X3D 7950X 7900X3D 7900X 7900 5950X 5900X 3950X 3900X"
    ),
    "AMD · Ryzen 7": models(
      "Ryzen 7 ",
      "9800X3D 9700X 8700G 7800X3D 7700X 7700 5800X3D 5800X 5700X3D 5700X 5700G 5700 3800X 3700X 2700X 2700 1800X 1700X 1700"
    ),
    "AMD · Ryzen 5": models(
      "Ryzen 5 ",
      "9600X 9600 8600G 8500G 7600X3D 7600X 7600 7500F 5600X3D 5600X 5600G 5600 5500 4600G 4500 3600XT 3600X 3600 3400G 2600X 2600 2400G 1600X 1600"
    ),
    "AMD · Ryzen 3": models("Ryzen 3 ", "5300G 4300G 4100 3300X 3200G 3100 2200G 1200"),
    "Intel · Core Ultra": models("Core Ultra ", "9_285K 9_285 7_265K 7_265KF 7_265 5_245K 5_245KF 5_235 5_225F"),
    "Intel · Core i9": models(
      "Core i9-",
      "14900KS 14900K 14900KF 14900 14900F 13900KS 13900K 13900KF 13900 13900F 12900KS 12900K 12900KF 12900 12900F 11900K 11900KF 11900 10900K 10900KF 10900 9900K 9900KF 9900"
    ),
    "Intel · Core i7": models(
      "Core i7-",
      "14700K 14700KF 14700 14700F 13700K 13700KF 13700 13700F 12700K 12700KF 12700 12700F 11700K 11700KF 11700 11700F 10700K 10700KF 10700 10700F 9700K 9700F 9700 8700K 8700 7700K 7700 6700K 6700 4790K 4770K"
    ),
    "Intel · Core i5": models(
      "Core i5-",
      "14600K 14600KF 14600 14500 14400 14400F 13600K 13600KF 13600 13500 13400 13400F 12600K 12600KF 12600 12500 12400 12400F 11600K 11600KF 11400 11400F 10600K 10400 10400F 9600K 9400F 8600K 8400 7600K 7500 6600K 6500 4690K"
    ),
    "Intel · Core i3": models("Core i3-", "14100 14100F 13100 13100F 12100 12100F 10105F 10100F 10100 9100F 8100"),
    "PC portables": [
      "Ryzen AI 9 HX 370",
      "Ryzen 9 7945HX",
      "Ryzen 7 8845HS",
      "Ryzen 7 7840HS",
      "Ryzen 7 6800H",
      "Ryzen 7 5800H",
      "Ryzen 5 5600H",
      "Core i9-14900HX",
      "Core i7-14700HX",
      "Core i7-13700H",
      "Core i5-13420H",
      "Core i7-12700H",
      "Core i5-12450H",
    ],
  },
  ram: {
    "Mémoire vive": [
      1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224,
      256, 384, 512, 768, 1024,
    ].map((n) => n + " Go"),
  },
  ddr: { "Type de mémoire": ["DDR2", "DDR3", "DDR4", "DDR5", "LPDDR4", "LPDDR4X", "LPDDR5", "LPDDR5X"] },
  speed: {
    "Débit mémoire": [
      800, 1066, 1333, 1600, 1866, 2133, 2400, 2666, 2800, 2933, 3000, 3200, 3466, 3600, 3733, 3800, 4000, 4266,
      4400, 4800, 5000, 5200, 5400, 5600, 5800, 6000, 6200, 6400, 6600, 6800, 7000, 7200, 7400, 7600, 7800, 8000,
      8200, 8400, 8600, 8800, 9000, 9600,
    ].map((n) => n + " MT/s"),
  },
  vram: {
    "Mémoire vidéo": [
      "Partagée",
      ...[1, 2, 3, 4, 6, 8, 10, 11, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96].map((n) => n + " Go"),
    ],
  },
  disk: {
    "Stockage du jeu": ["SSD NVMe", "SSD SATA", "HDD", "SSHD", "SSD externe", "HDD externe", "Carte microSD"],
  },
  resolution: {
    Standard: ["720p", "900p", "1080p", "1440p", "2160p", "4320p"],
    "Autres formats": [
      "1366 × 768",
      "1920 × 1200",
      "2560 × 1080",
      "2560 × 1600",
      "3440 × 1440",
      "3840 × 1600",
      "5120 × 1440",
      "5120 × 2160",
    ],
  },
};

// Les deux fenêtres partagent les mêmes menus. Seules les valeurs changent à l’ouverture.
const hardwareMenus = [];

function createMenu(key, label) {
  const field = document.createElement("div");
  const title = document.createElement("label");
  title.textContent = label;
  const select = document.createElement("select");
  if (key in extraSpecs) select.add(new Option("Non précisé"));
  for (const [family, models] of Object.entries(components[key])) {
    const group = document.createElement("optgroup");
    group.label = family;
    for (const model of models) group.append(new Option(model));
    select.append(group);
  }
  select.add(new Option("Autre…", ""));

  const custom = document.createElement("input");
  custom.name = key;
  custom.required = true;
  custom.maxLength = key === "gpu" || key === "cpu" ? 80 : 40;
  custom.placeholder = "Saisir une valeur";
  custom.setAttribute("aria-label", "Saisie libre pour " + label);

  function toggleCustom() {
    // Un seul des deux champs doit figurer dans FormData.
    const manual = select.value === "";
    select.name = manual ? "" : key;
    custom.disabled = custom.hidden = !manual;
  }
  select.onchange = () => {
    toggleCustom();
    if (!custom.disabled) custom.focus();
  };
  title.append(select);
  field.append(title, custom);

  function setValue(value) {
    select.value = value;
    custom.value = select.selectedIndex < 0 ? value : "";
    if (select.selectedIndex < 0) select.value = "";
    toggleCustom();
  }
  return { key, field, setValue };
}

function fillHardware(form, values) {
  if (!hardwareMenus.length) {
    for (const [key, label] of Object.entries(componentLabels)) hardwareMenus.push(createMenu(key, label));
  }
  const block = form.querySelector(".hardware");
  for (const menu of hardwareMenus) {
    if (menu.field.parentNode !== block) block.append(menu.field);
    menu.setValue(values[menu.key]);
  }
}
