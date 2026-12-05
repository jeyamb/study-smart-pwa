/* Allow-list HTML sanitiser for notes, mirroring app/sanitize.py.
   Notes created offline are shown before the server has cleaned them, so the
   browser applies the same rules before inserting any note HTML into the page. */
(function (root) {
  "use strict";
  const SS = (root.SS = root.SS || {});

  const ALLOWED = new Set(["P", "BR", "DIV", "SPAN", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "DEL", "MARK",
    "SUB", "SUP", "H1", "H2", "H3", "H4", "UL", "OL", "LI", "BLOCKQUOTE", "PRE", "CODE", "HR", "A", "IMG",
    "TABLE", "THEAD", "TBODY", "TR", "TH", "TD"]);
  const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "NOSCRIPT", "TEMPLATE", "SVG", "MATH", "LINK", "META"]);
  const ATTRS = { A: ["href", "title"], IMG: ["src", "alt", "title"], TD: ["colspan", "rowspan"], TH: ["colspan", "rowspan"], CODE: ["class"], PRE: ["class"] };
  const SAFE_HREF = /^(https?:|mailto:|#)/i;
  const SAFE_IMG = /^(data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\s]+$|https?:|\/static\/)/i;
  const SAFE_CLASS = /^language-[a-z0-9+#-]{1,20}$/i;
  const SAFE_SPAN = /^[1-9][0-9]?$/;

  function cleanNode(node, doc) {
    const out = doc.createDocumentFragment();
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        out.appendChild(doc.createTextNode(child.nodeValue));
      } else if (child.nodeType === 1) {
        const tag = child.tagName.toUpperCase();
        if (DROP.has(tag)) return;
        if (!ALLOWED.has(tag)) { out.appendChild(cleanNode(child, doc)); return; }  // keep text, drop tag
        const el = doc.createElement(tag.toLowerCase());
        (ATTRS[tag] || []).forEach((name) => {
          const v = (child.getAttribute(name) || "").trim();
          if (!v) return;
          if (name === "href" && !SAFE_HREF.test(v)) return;
          if (name === "src" && !SAFE_IMG.test(v)) return;
          if (name === "class" && !SAFE_CLASS.test(v)) return;
          if ((name === "colspan" || name === "rowspan") && !SAFE_SPAN.test(v)) return;
          el.setAttribute(name, v);
        });
        if (tag === "A") { el.setAttribute("rel", "noopener noreferrer"); el.setAttribute("target", "_blank"); }
        el.appendChild(cleanNode(child, doc));
        out.appendChild(el);
      }
    });
    return out;
  }

  /** Returns safe HTML text. */
  function sanitizeHtml(html) {
    const parsed = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html");
    const container = document.createElement("div");
    container.appendChild(cleanNode(parsed.body, document));
    return container.innerHTML;
  }

  // Block elements separate words ("<p>Why?</p><p>There</p>" -> "Why? There"); inline ones do not
  // ("<b>Lamport</b>'s" -> "Lamport's"). Same rule as html_to_text in app/sanitize.py.
  const BLOCK_TAGS = /^(P|DIV|H[1-6]|LI|UL|OL|BLOCKQUOTE|PRE|TABLE|THEAD|TBODY|TR|TD|TH|BR|HR)$/;
  function htmlToText(html) {
    const parsed = new DOMParser().parseFromString(`<body>${html || ""}</body>`, "text/html");
    const out = [];
    (function walk(node) {
      for (const c of node.childNodes) {
        if (c.nodeType === 3) out.push(c.nodeValue);
        else if (c.nodeType === 1) {
          const block = BLOCK_TAGS.test(c.nodeName);
          if (block) out.push(" ");
          walk(c);
          if (block) out.push(" ");
        }
      }
    })(parsed.body);
    return out.join("").replace(/\s+/g, " ").trim();
  }

  SS.sanitize = { sanitizeHtml, htmlToText };
})(typeof self !== "undefined" ? self : window);
