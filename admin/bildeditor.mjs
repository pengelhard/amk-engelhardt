/**
 * Zuschnitt im Browser. Die Datei bleibt 4:3-WebP, damit /api/admin/publish sie annimmt.
 * Andere Seitenverhältnisse sitzen darin mit hellem Rand.
 */

export function oeffneBildeditor(bild) {
  return new Promise(function (resolve) {
    var dialog = document.getElementById("bild-editor");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.id = "bild-editor";
      dialog.className = "bild-editor";
      dialog.innerHTML = [
        '<div class="bild-editor-kopf"><h2>Foto zuschneiden</h2>',
        '<button type="button" class="btn" data-schliessen>Schließen</button></div>',
        '<div class="bild-editor-buehne"><canvas data-crop="0,0,0,0"></canvas></div>',
        '<div class="bild-editor-werkzeug" role="group" aria-label="Zuschnitt">',
        '<p class="bild-editor-hinweis">4:3 ist das ideale Bildformat. Andere Formate bleiben möglich und werden mit Rand in 4:3 eingepasst.</p>',
        '<button type="button" class="btn ist-an" data-ratio="1.333" aria-pressed="true">4:3 ideal</button>',
        '<button type="button" class="btn" data-ratio="0" aria-pressed="false">Frei</button>',
        '<button type="button" class="btn" data-ratio="1" aria-pressed="false">1:1</button>',
        '<button type="button" class="btn" data-ratio="1.777" aria-pressed="false">16:9</button>',
        '<button type="button" class="btn" data-rot="-90">90° links</button>',
        '<button type="button" class="btn" data-rot="90">90° rechts</button>',
        '<button type="button" class="btn" data-reset>Zurücksetzen</button>',
        '<button type="button" class="btn" data-zoom-schritt="-0.15" aria-label="Verkleinern">−</button>',
        '<label>Zoom <input data-zoom type="range" min="1" max="4" step="0.01" value="1"></label>',
        '<button type="button" class="btn" data-zoom-schritt="0.15" aria-label="Vergrößern">+</button>',
        "</div>",
        '<div class="bild-editor-fuss">',
        '<button type="button" class="btn btn-prim" data-ok>Zuschnitt übernehmen</button>',
        '<button type="button" class="btn" data-ab>Abbrechen</button></div>',
      ].join("");
      document.body.appendChild(dialog);
    }
    var canvas = dialog.querySelector("canvas");
    var zoomFeld = dialog.querySelector("[data-zoom]");
    var ratio = 4 / 3;
    var rot = 0;
    var zoom = 1;
    var panX = 0;
    var panY = 0;
    var crop = { x: 20, y: 20, w: 120, h: 90 };
    var zeiger = new Map();
    var drag = null;
    var pinch = null;
    var fertig = false;

    function cssGroesse() {
      var buehne = canvas.parentElement;
      return {
        w: Math.max(1, buehne.clientWidth),
        h: Math.max(1, buehne.clientHeight),
      };
    }

    function dpr() {
      return Math.min(window.devicePixelRatio || 1, 2);
    }

    function passend() {
      var box = cssGroesse();
      var faktor = dpr();
      canvas.width = Math.max(1, Math.floor(box.w * faktor));
      canvas.height = Math.max(1, Math.floor(box.h * faktor));
    }

    function basis() {
      var box = cssGroesse();
      var winkel = rot;
      var rw = Math.abs(Math.cos(winkel)) * bild.width + Math.abs(Math.sin(winkel)) * bild.height;
      var rh = Math.abs(Math.sin(winkel)) * bild.width + Math.abs(Math.cos(winkel)) * bild.height;
      return Math.min(box.w / rw, box.h / rh) * 0.92;
    }

    function setzeRahmen() {
      var box = cssGroesse();
      var maxW = box.w * 0.86;
      var maxH = box.h * 0.86;
      var w = maxW;
      var h = ratio ? w / ratio : maxH;
      if (h > maxH) {
        h = maxH;
        w = ratio ? h * ratio : maxW;
      }
      crop = { x: (box.w - w) / 2, y: (box.h - h) / 2, w: w, h: h };
    }

    function klemme() {
      var box = cssGroesse();
      crop.w = Math.max(48, Math.min(crop.w, box.w - 8));
      crop.h = Math.max(48, Math.min(crop.h, box.h - 8));
      crop.x = Math.max(4, Math.min(crop.x, box.w - crop.w - 4));
      crop.y = Math.max(4, Math.min(crop.y, box.h - crop.h - 4));
    }

    function zeichne(mitRahmen) {
      passend();
      var box = cssGroesse();
      var ctx = canvas.getContext("2d");
      var faktor = dpr();
      ctx.setTransform(faktor, 0, 0, faktor, 0, 0);
      ctx.clearRect(0, 0, box.w, box.h);
      ctx.fillStyle = "#141412";
      ctx.fillRect(0, 0, box.w, box.h);
      ctx.save();
      ctx.translate(box.w / 2 + panX, box.h / 2 + panY);
      ctx.rotate(rot);
      var s = basis() * zoom;
      ctx.scale(s, s);
      ctx.drawImage(bild, -bild.width / 2, -bild.height / 2);
      ctx.restore();
      if (!mitRahmen) return;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.beginPath();
      ctx.rect(0, 0, box.w, box.h);
      ctx.rect(crop.x, crop.y, crop.w, crop.h);
      ctx.fill("evenodd");
      ctx.strokeStyle = "rgba(255,255,255,.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      var i;
      for (i = 1; i <= 2; i += 1) {
        ctx.moveTo(crop.x + (crop.w * i) / 3, crop.y);
        ctx.lineTo(crop.x + (crop.w * i) / 3, crop.y + crop.h);
        ctx.moveTo(crop.x, crop.y + (crop.h * i) / 3);
        ctx.lineTo(crop.x + crop.w, crop.y + (crop.h * i) / 3);
      }
      ctx.stroke();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.strokeRect(crop.x, crop.y, crop.w, crop.h);
      ctx.fillStyle = "#fff";
      var griffe = [
        [crop.x, crop.y], [crop.x + crop.w / 2, crop.y], [crop.x + crop.w, crop.y],
        [crop.x + crop.w, crop.y + crop.h / 2], [crop.x + crop.w, crop.y + crop.h],
        [crop.x + crop.w / 2, crop.y + crop.h], [crop.x, crop.y + crop.h], [crop.x, crop.y + crop.h / 2],
      ];
      griffe.forEach(function (punkt) {
        ctx.fillRect(punkt[0] - 7, punkt[1] - 7, 14, 14);
      });
      ctx.restore();
      canvas.dataset.crop = [crop.x, crop.y, crop.w, crop.h].map(function (zahl) {
        return String(Math.round(zahl));
      }).join(",");
    }

    function treffer(p) {
      var stellen = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
      var punkte = [
        [crop.x, crop.y], [crop.x + crop.w / 2, crop.y], [crop.x + crop.w, crop.y],
        [crop.x + crop.w, crop.y + crop.h / 2], [crop.x + crop.w, crop.y + crop.h],
        [crop.x + crop.w / 2, crop.y + crop.h], [crop.x, crop.y + crop.h], [crop.x, crop.y + crop.h / 2],
      ];
      var i;
      for (i = 0; i < punkte.length; i += 1) {
        if (Math.abs(p.x - punkte[i][0]) <= 22 && Math.abs(p.y - punkte[i][1]) <= 22) return stellen[i];
      }
      if (p.x >= crop.x && p.x <= crop.x + crop.w && p.y >= crop.y && p.y <= crop.y + crop.h) return "move";
      return "pan";
    }

    function punkt(event) {
      var rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }

    function abstand(a, b) {
      return Math.hypot(a.x - b.x, a.y - b.y) || 1;
    }

    function markiereFormat(aktiv) {
      dialog.querySelectorAll("[data-ratio]").forEach(function (andere) {
        var an = andere === aktiv;
        andere.classList.toggle("ist-an", an);
        andere.setAttribute("aria-pressed", an ? "true" : "false");
      });
    }

    function setzeZoom(wert) {
      zoom = Math.max(1, Math.min(4, wert));
      zoomFeld.value = String(zoom);
      zeichne(true);
    }

    function zu(wert) {
      if (fertig) return;
      fertig = true;
      dialog.removeEventListener("close", beiClose);
      dialog.close();
      resolve(wert);
    }

    function beiClose() { zu(null); }

    dialog.querySelector("[data-schliessen]").onclick = function () { zu(null); };
    dialog.querySelector("[data-ab]").onclick = function () { zu(null); };
    dialog.querySelector("[data-ok]").onclick = function () {
      zeichne(false);
      var faktor = dpr();
      var aus = document.createElement("canvas");
      aus.width = 1200;
      aus.height = 900;
      var ctx = aus.getContext("2d");
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(0, 0, 1200, 900);
      var skala = Math.min(1200 / crop.w, 900 / crop.h);
      var dw = crop.w * skala;
      var dh = crop.h * skala;
      ctx.drawImage(
        canvas,
        crop.x * faktor, crop.y * faktor, crop.w * faktor, crop.h * faktor,
        (1200 - dw) / 2, (900 - dh) / 2, dw, dh,
      );
      zu(aus);
    };
    dialog.querySelectorAll("[data-ratio]").forEach(function (knopf) {
      knopf.onclick = function () {
        ratio = Number(knopf.getAttribute("data-ratio")) || 0;
        markiereFormat(knopf);
        setzeRahmen();
        zeichne(true);
      };
    });
    dialog.querySelectorAll("[data-rot]").forEach(function (knopf) {
      knopf.onclick = function () {
        rot += (Number(knopf.getAttribute("data-rot")) * Math.PI) / 180;
        var grad = Math.round((rot * 180) / Math.PI);
        dialog.dataset.drehung = String(((grad % 360) + 360) % 360);
        zeichne(true);
      };
    });
    dialog.querySelector("[data-reset]").onclick = function () {
      rot = 0;
      panX = 0;
      panY = 0;
      ratio = 4 / 3;
      dialog.dataset.drehung = "0";
      markiereFormat(dialog.querySelector('[data-ratio="1.333"]'));
      setzeZoom(1);
      setzeRahmen();
      zeichne(true);
    };
    dialog.querySelectorAll("[data-zoom-schritt]").forEach(function (knopf) {
      knopf.onclick = function () { setzeZoom(zoom + Number(knopf.getAttribute("data-zoom-schritt"))); };
    });
    zoomFeld.oninput = function () { setzeZoom(Number(zoomFeld.value)); };

    canvas.onpointerdown = function (event) {
      if (event.button != null && event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      var p = punkt(event);
      zeiger.set(event.pointerId, p);
      if (zeiger.size >= 2) {
        var beide = Array.from(zeiger.values());
        pinch = { dist: abstand(beide[0], beide[1]), zoom: zoom };
        drag = null;
        return;
      }
      drag = { art: treffer(p), x: p.x, y: p.y, crop: { x: crop.x, y: crop.y, w: crop.w, h: crop.h }, panX: panX, panY: panY };
    };
    canvas.onpointermove = function (event) {
      if (!zeiger.has(event.pointerId)) return;
      zeiger.set(event.pointerId, punkt(event));
      if (zeiger.size >= 2 && pinch) {
        var beide = Array.from(zeiger.values());
        setzeZoom(pinch.zoom * (abstand(beide[0], beide[1]) / pinch.dist));
        return;
      }
      if (!drag) return;
      var p = punkt(event);
      var dx = p.x - drag.x;
      var dy = p.y - drag.y;
      if (drag.art === "pan") {
        panX = drag.panX + dx;
        panY = drag.panY + dy;
      } else if (drag.art === "move") {
        crop.x = drag.crop.x + dx;
        crop.y = drag.crop.y + dy;
        klemme();
      } else {
        var links = drag.art.indexOf("w") >= 0;
        var rechts = drag.art.indexOf("e") >= 0;
        var oben = drag.art.indexOf("n") >= 0;
        var unten = drag.art.indexOf("s") >= 0;
        var x = drag.crop.x;
        var y = drag.crop.y;
        var w = drag.crop.w;
        var h = drag.crop.h;
        if (links) { x += dx; w -= dx; }
        if (rechts) w += dx;
        if (oben) { y += dy; h -= dy; }
        if (unten) h += dy;
        if (ratio) {
          if (links || rechts) h = w / ratio;
          else w = h * ratio;
          if (oben && !links && !rechts) y = drag.crop.y + drag.crop.h - h;
          if (links && !oben && !unten) x = drag.crop.x + drag.crop.w - w;
        }
        crop = { x: x, y: y, w: Math.max(48, w), h: Math.max(48, h) };
        klemme();
      }
      zeichne(true);
    };
    function los(event) {
      zeiger.delete(event.pointerId);
      if (zeiger.size < 2) pinch = null;
      if (!zeiger.size) drag = null;
    }
    canvas.onpointerup = los;
    canvas.onpointercancel = los;

    dialog.addEventListener("close", beiClose);
    dialog.dataset.drehung = "0";
    ratio = 4 / 3;
    markiereFormat(dialog.querySelector('[data-ratio="1.333"]'));
    dialog.showModal();
    requestAnimationFrame(function () {
      setzeZoom(1);
      setzeRahmen();
      zeichne(true);
    });
  });
}
