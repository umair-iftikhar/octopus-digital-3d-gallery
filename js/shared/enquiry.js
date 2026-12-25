/**
 * ENQUIRY: "My list" and the message that a visitor can send from it. Both pages share the list and the form.
 */
window.ENQUIRY = (() => {
  /** [id, name] */
  const PRODUCTS = [
    ["omniconnect", "OmniConnect™"],
    ["omnioee", "OmniOEE"],
    ["ems", "Energy monitoring"],
    ["apx", "Asset Performance X"],
    ["digitallog", "Digital Log"],
    ["fintechfuel", "Fintech Fuel"],
    ["omnichat", "OmniChat"],
    ["omnidocs", "OmniDocs"],
  ];

  /** Topics of the gas field: [station id, name, icon] */
  const GAS_TOPICS = [
    ["wells", "Live wells", "omniconnect"],
    ["round", "The operator's round", "digitallog"],
    ["corr", "Corrosion control", "digitallog"],
    ["patrol", "Pipeline patrol and pigging", "digitallog"],
    ["amine", "Foaming early warning", "apx"],
    ["pumps", "Amine pumps and strainers", "apx"],
    ["membrane", "Membrane life", "apx"],
    ["teg", "Dehydration and packaged skids", "omniconnect"],
    ["comp", "Compressors and power", "digitallog"],
    ["meter", "Sales gas metering", "omniconnect"],
    ["hse", "Safety, permits and emissions", "digitallog"],
    ["ctrl", "How the data leaves the plant", "omniconnect"],
    ["rig", "Live rig data", "omniconnect"],
    ["rigdl", "Rig checklists", "digitallog"],
    ["rigdoc", "Ask the rig manuals", "omnidocs"],
    ["cam", "Safety cameras with AI", "camera"],
    ["net", "Pressure at the end of the line", "omniconnect"],
    ["tbs", "Town border station", "omniconnect"],
    ["wall", "The whole company on one wall", "omniconnect"],
    ["chat", "Ask the field", "omnichat"],
    ["fin", "Field economics", "apx"],
    ["moc", "Management of change", "tour"],
  ];

  /** Form fields: [id, label, input type, autocomplete, example] */
  const FIELDS = [
    ["name", "Your name", "text", "name", "Optional"],
    ["company", "Company name", "text", "organization", "ABC Energy"],
    ["email", "Email", "email", "email", "name@company.com"],
    ["phone", "Phone number", "tel", "tel", "0300 1234567"],
  ];

  /* ---------- what was chosen, and by whom ---------- */

  /** Ids of the chosen products and gas topics, and the details typed in the form. */
  const enquiry = { products: [], gasTopics: [], visitor: {} };
  const listeners = [];

  const load = () => {
    enquiry.products = MEMORY.get("liked", []);
    enquiry.gasTopics = MEMORY.get("gasliked", []);
    enquiry.visitor = MEMORY.get("lead", {});
  };
  const tellListeners = () => listeners.forEach((listener) => listener());

  /** Calls back when the list or the details change, also in another tab. */
  const onChange = (listener) => listeners.push(listener);
  load();
  MEMORY.onChange(() => {
    load();
    tellListeners();
  });

  const toggleProduct = (id) => {
    enquiry.products = UI.toggled(enquiry.products, id);
    MEMORY.set("liked", enquiry.products);
    tellListeners();
  };
  const toggleGasTopic = (id) => {
    enquiry.gasTopics = UI.toggled(enquiry.gasTopics, id);
    MEMORY.set("gasliked", enquiry.gasTopics);
    tellListeners();
  };
  const setDetail = (field, value) => {
    enquiry.visitor[field] = value;
    MEMORY.set("lead", enquiry.visitor);
    tellListeners();
  };
  const count = () => enquiry.products.length + enquiry.gasTopics.length;

  /** Forgets the visitor, so the next person starts fresh. */
  const startFresh = () => {
    MEMORY.forgetVisitor();
    load();
    tellListeners();
  };

  /* ---------- the message ---------- */

  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  /** What the visitor still has to do before sending, or "" when all is there. */
  const missing = () => {
    const { company, email = "", phone = "" } = enquiry.visitor;
    if (!count()) {
      return "Choose at least one";
    }
    if (!company) {
      return "Add your company name";
    }
    if (!EMAIL.test(email)) {
      return "Add your email";
    }
    return phone.replace(/\D/g, "").length < 7 ? "Add your phone number" : "";
  };

  /** Names of the chosen ids, in the order of choosing. */
  const namesOf = (ids, choices) =>
    ids.map((id) => (choices.find((choice) => choice[0] === id) || [])[1]).filter(Boolean);

  /** The message for WhatsApp or email. */
  const message = () => {
    const { name, company = "", email = "", phone = "" } = enquiry.visitor;
    const products = namesOf(enquiry.products, PRODUCTS);
    const gasTopics = namesOf(enquiry.gasTopics, GAS_TOPICS);
    return [
      "Hello, we would like to know more about:",
      products.length ? "Products: " + products.join(", ") : null,
      gasTopics.length ? "Oil and gas: " + gasTopics.join(", ") : null,
      "",
      name ? "Name: " + name : null,
      "Company: " + company,
      "Email: " + email,
      "Phone: " + phone,
    ]
      .filter((line) => line !== null)
      .join("\n");
  };

  const sendByWhatsApp = () => {
    const number = CONFIG.whatsapp;
    window.open(`https://wa.me/${number}?text=${encodeURIComponent(message())}`, "_blank", "noopener");
  };

  const sendByEmail = (subject) => {
    const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message())}`;
    location.href = `mailto:${CONFIG.email}?${query}`;
    UI.toast("Press send in the window that opens");
  };

  /* ---------- parts for the panel ---------- */

  const field = ([id, label, type, autocomplete, placeholder], onInput) => {
    const value = enquiry.visitor[id] || "";
    const input = UI.element("input", { type, id: "ld-" + id, value, autocomplete, placeholder });
    input.oninput = () => {
      setDetail(id, input.value.trim());
      onInput();
    };
    return [UI.element("label", { for: "ld-" + id }, label), input];
  };

  /**
   * The list with everything that belongs to it: tiles to choose, the contact details and the buttons to send.
   * @param {object} options
   * @param {Array} options.gasTopics the topics of the gas field to show
   * @param {boolean} [options.gasTopicsFirst] on the page of the gas field they come before the products
   * @param {string} options.subject of the email
   */
  const form = ({ gasTopics, subject, gasTopicsFirst = false }) => {
    const send = UI.element("div", { class: "send" });
    const update = () => {
      const todo = missing();
      const whatsApp = UI.button("Send by WhatsApp", sendByWhatsApp, "primary", "send");
      const email = UI.button("Send by email", () => sendByEmail(subject), "primary", "send");
      whatsApp.disabled = email.disabled = !!todo;
      send.replaceChildren(
        UI.element("b", { role: "status" }, todo || count() + " chosen, ready to send"),
        UI.row(
          whatsApp,
          email,
          UI.button("Book a meeting", () => UI.openLink(CONFIG.booking)),
        ),
      );
    };
    const tiles = (choices, isChosen, toggle) =>
      UI.element(
        "div",
        { class: "tiles small" },
        choices.map(([id, name, icon = id]) =>
          UI.choiceTile(
            name,
            icon,
            () => isChosen(id),
            () => {
              toggle(id);
              update();
            },
          ),
        ),
      );
    const productTiles = tiles(PRODUCTS, (id) => enquiry.products.includes(id), toggleProduct);
    const gasTiles = tiles(gasTopics, (id) => enquiry.gasTopics.includes(id), toggleGasTopic);
    const details = UI.element(
      "div",
      { class: "form lead" },
      FIELDS.map((definition) => field(definition, update)),
    );
    update();
    if (gasTopicsFirst) {
      return [UI.heading("In the gas field"), gasTiles, UI.heading("Products"), productTiles, details, send];
    }
    return [productTiles, gasTopics.length ? [UI.heading("From the gas field"), gasTiles] : null, details, send];
  };

  /** Heart button: puts something on the list or takes it off. */
  const likeButton = (isLiked, toggle) => {
    const node = UI.button(
      "",
      () => {
        toggle();
        show();
      },
      "like",
    );
    const show = () => {
      node.innerHTML = iconSVG("heart") + (isLiked() ? "On my list" : "Add to my list");
      node.setAttribute("aria-pressed", String(isLiked()));
    };
    show();
    return node;
  };
  const likeProduct = (id) =>
    likeButton(
      () => enquiry.products.includes(id),
      () => toggleProduct(id),
    );
  const likeGasTopic = (id) =>
    likeButton(
      () => enquiry.gasTopics.includes(id),
      () => toggleGasTopic(id),
    );

  /** Shows the number of chosen things on a menu button, and keeps it up to date. */
  const showCountOn = (menuButton) => {
    const show = () => {
      menuButton.dataset.n = count() || "";
      menuButton.classList.toggle("has", count() > 0);
    };
    onChange(show);
    show();
  };

  return Object.assign(enquiry, {
    PRODUCTS,
    GAS_TOPICS,
    onChange,
    toggleProduct,
    setDetail,
    missing,
    message,
    startFresh,
    form,
    likeProduct,
    likeGasTopic,
    showCountOn,
  });
})();
