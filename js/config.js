/* ============================================================================
   ELIJAH'S BAPTISM — CONTENT & SETTINGS
   ----------------------------------------------------------------------------
   This is the only file you need to edit to change what guests see.
   After editing, redeploy the site (Vercel does this automatically when you
   push to GitHub, or run `vercel --prod`).

   Anything marked TODO is placeholder sample content. Replace it with the
   real details when you have them.
   ========================================================================== */

window.INVITATION_CONFIG = {
  /* ---------------------------------------------------------------------
     1. THE BABY & THE COVER
     --------------------------------------------------------------------- */
  babyName: "Elijah Harper A. Andeza",

  // Shown under the name in the hero. Keep it warm and short.
  parentsLine: "With love, Patrick & Siena Andeza", // TODO real parents' names

  heroTagline:
    "We're celebrating Elijah's baptism, and we'd love you to be there.",

  /* ---------------------------------------------------------------------
     2. THE EVENT
     datetime = the venue's LOCAL date and time, written YYYY-MM-DDTHH:MM:SS.
     Do not convert it to UTC — the site converts it using `timezone` below,
     so guests in other countries see the correct countdown.
     --------------------------------------------------------------------- */
  event: {
    datetime: "2026-12-08T11:00:00", // TODO real date & time
    timezone: "Asia/Manila", // IANA timezone name
    timezoneLabel: "",

    ceremonyVenue: "Unida Christian Church", // TODO
    ceremonyAddress: "6 Buenamar Dr, Novaliches Proper, Quezon City", // TODO
    mapsUrl:
      "https://maps.app.goo.gl/XHDmJnrCwRr8zjdp6", // TODO
  },

  /* ---------------------------------------------------------------------
     3. RECEPTION
     --------------------------------------------------------------------- */
  reception: {
    venue: "The Aldave-Andeza Residences", // TODO
    address: "1 Diego Silang, T.S. Cruz Subd., Novaliches, Quezon City", // TODO
    time: "12:00 in the afternoon", // TODO
    notes:
      "Come back to the house after the church. There will be a simple lunch, refreshments, and room to sit and catch up.", // TODO
    mapsUrl:
      "https://maps.app.goo.gl/1awdjQrvEdbZGGBM6", // TODO
  },

  /* ---------------------------------------------------------------------
     4. DRESS CODE
     `swatches` are the little colour dots. Use the palette hex values.
     --------------------------------------------------------------------- */
  dressCode: {
    note:
      "Wear whichever shades you love most. Anything comfortable and a little soft is perfect.",
    swatches: [
      { name: "Steel blue", hex: "#88A8CC" },
      { name: "Pale blue", hex: "#ACC3DB" },
      { name: "Sand", hex: "#C9AB84" },
      { name: "Caramel", hex: "#BF9669" },
      { name: "Deep blue", hex: "#24334C" },
      { name: "Deep brown", hex: "#3F2C1B" },
    ],
  },

  /* ---------------------------------------------------------------------
     5. GODPARENTS
     role is free text — "Ninong" / "Ninang" / "Godfather" / "Godmother".
     Ninong and Ninang are shown as two groups. If the array is empty, the
     whole section is hidden automatically.
     --------------------------------------------------------------------- */
  godparents: [
    { name: "Louis Ambalneg", role: "Ninong" }, // TODO
    { name: "Rachelle Ann Dalde", role: "Ninang" },
    { name: "Nero Joachim", role: "Ninong" },
    { name: "Nicole Agtarap", role: "Ninang" },
    { name: "Edgardo Mamaril", role: "Ninong" },
    { name: "Rachel Banzal", role: "Ninang" },
    { name: "Joseph Palma", role: "Ninong" },
    { name: "Neri Ilustre", role: "Ninang" },
    { name: "Adrian Bernardino", role: "Ninong" },
    { name: "Martus Gerodias", role: "Ninong" },
    { name: "Joseph Jay Cruz", role: "Ninong" },
    { name: "Jofel Bote", role: "Ninong" },
    { name: "Ptr. Jeremias Reyes", role: "Ninong" },
    { name: "Jeffrey Kuizon", role: "Ninong" },
    { name: "Lyndon Keith Adona", role: "Ninong" },
    { name: "Mike Mangrobang", role: "Ninong" },
    { name: "Lindy Ann Adona", role: "Ninang" },
    { name: "Ella Joy Adona", role: "Ninang" }
  ],

  /* ---------------------------------------------------------------------
     6. PHOTOS
     Put these six files in assets/photos/:
       baby-01.jpg  hero, large arch
       baby-02.jpg  round seal on the envelope
       church.jpg   the ceremony photo
       baby-03.jpg  beside the RSVP card
       baby-04.jpg  framed portrait by the godparents
       baby-05.jpg  arch in the footer

     Slot names are `hero`, `envelope`, `ceremony`, `rsvp`, `godparents`,
     `footer`. Reassign a file by changing `slot`; the placement moves with
     it. The `srcset` files are made by `node optimize-photos.mjs` — if they
     are missing, the browser quietly falls back to the main `src`.

     width/height are the main image's real pixel size (prevents layout
     shift). focalPoint keeps faces inside the crop on narrow screens.
     --------------------------------------------------------------------- */
  photos: [
    {
      slot: "hero",
      src: "assets/photos/baby-01.png",
      srcset:
        "assets/photos/baby-01-900.webp 900w",
      sizes: "(min-width: 900px) 30rem, 86vw",
      width: 1368,
      height: 912,
      alt: "Baby Elijah looking toward the camera.", // TODO real photo description
      focalPoint: "50% 38%",
    },
    {
      slot: "envelope",
      src: "assets/photos/baby-02.png",
      srcset:
        "assets/photos/baby-02-900.webp 900w",
      sizes: "96px",
      width: 1368,
      height: 912,
      alt: "",
      focalPoint: "50% 40%",
    },
    {
      slot: "ceremony",
      src: "assets/photos/church.jpg",
      srcset:
        "assets/photos/church-900.webp 900w, assets/photos/church-1600.webp 1600w",
      sizes: "(min-width: 900px) 28rem, 84vw",
      width: 2048,
      height: 1365,
      alt: "The church where Elijah will be baptized.", // TODO real photo description
      focalPoint: "50% 55%",
    },
    {
      slot: "rsvp",
      src: "assets/photos/baby-03.png",
      srcset:
        "assets/photos/baby-03-900.webp 900w",
      sizes: "(min-width: 900px) 24rem, 70vw",
      width: 1368,
      height: 912,
      alt: "Elijah wrapped in a soft blanket.", // TODO real photo description
      focalPoint: "50% 35%",
    },
    {
      slot: "godparents",
      src: "assets/photos/baby-04.jpg",
      srcset:
        "assets/photos/baby-04-900.webp 900w, assets/photos/baby-04-1600.webp 1600w",
      sizes: "(min-width: 900px) 20rem, 60vw",
      width: 3744,
      height: 2496,
      alt: "A quiet portrait of Elijah.", // TODO real photo description
      focalPoint: "50% 32%",
    },
    {
      slot: "footer",
      src: "assets/photos/baby-05.png",
      sizes: "(min-width: 900px) 18rem, 50vw",
      width: 1368,
      height: 912,
      alt: "Elijah asleep.", // TODO real photo description
      focalPoint: "50% 45%",
    },
  ],

  /* ---------------------------------------------------------------------
     7. GOUACHE ILLUSTRATIONS
     Decorative nursery paintings in assets/art/. Every file is optional: a
     missing one is skipped without leaving a gap. `placement` picks the
     section; `size` can be "sm", "md" or "lg". alt is empty on purpose —
     these are decoration, hidden from screen readers.
     --------------------------------------------------------------------- */
  illustrations: [
    { id: "moon-stars",     src: "assets/art/moon-stars.webp",     placement: "envelope",   size: "sm", alt: "" },
    { id: "cloud-a",        src: "assets/art/cloud-a.webp",        placement: "envelope",   size: "sm", alt: "" },
    { id: "cloud-b",        src: "assets/art/cloud-b.webp",        placement: "envelope",   size: "sm", alt: "" },
    { id: "booties",        src: "assets/art/booties.webp",        placement: "envelope",   size: "sm", alt: "" },
    { id: "balloon",        src: "assets/art/balloon.webp",        placement: "hero",       size: "md", alt: "" },
    { id: "cloud-a",        src: "assets/art/cloud-a.webp",        placement: "hero",       size: "sm", alt: "" },
    { id: "carousel-horse", src: "assets/art/carousel-horse.webp", placement: "countdown",  size: "md", alt: "" },
    { id: "dove",           src: "assets/art/dove.webp",           placement: "ceremony",   size: "sm", alt: "" },
    { id: "booties",        src: "assets/art/booties.webp",        placement: "reception",  size: "md", alt: "" },
    { id: "blocks",         src: "assets/art/blocks.webp",         placement: "dress",      size: "md", alt: "" },
    { id: "teddy",          src: "assets/art/teddy.webp",          placement: "rsvp",       size: "md", alt: "" },
    { id: "rocking-horse",  src: "assets/art/rocking-horse.webp",  placement: "registry",   size: "md", alt: "" },
    { id: "cloud-b",        src: "assets/art/cloud-b.webp",        placement: "registry",   size: "sm", alt: "" },
    { id: "moon-stars",     src: "assets/art/moon-stars.webp",     placement: "footer",     size: "sm", alt: "" },
    { id: "shell",          src: "assets/art/shell.webp",          placement: "footer",     size: "sm", alt: "" },
  ],

  /* ---------------------------------------------------------------------
     8. RSVP
     deadline is local venue time. After it passes the form still works —
     guests simply see a gentle "still happy to hear from you" notice.
     --------------------------------------------------------------------- */
  rsvp: {
    deadline: "2026-12-05T23:59:59", // TODO
    maxGuestsPerRsvp: 10, // includes the guest themselves
  },

  /* ---------------------------------------------------------------------
     9. GIFTS
     type: "item"  -> reservable by up to `maxReservations` different guests;
                      set maxReservations to null for unlimited reservations
     type: "money" -> unlimited reservations, maxReservations must be null
     IMPORTANT: after editing, update the GIFTS constant in
     apps-script/Code.gs to match. The server is the source of truth.
     --------------------------------------------------------------------- */
  gifts: [
    {
      id: "tape-large",
      name: "EQ/Moosegear Tape (Large)",
      note: "Large-size diapers for the growing months ahead. He goes through a lot of these!",
      type: "item",
      maxReservations: null,
    },
    {
      id: "water-wipes",
      name: "EQ Water Wipes",
      note: "Gentle, soft wipes for his sensitive skin, and we'll use plenty.",
      type: "item",
      maxReservations: null,
    },
    {
      id: "barrier-cream",
      name: "Mustela 123 Vitamin Barrier Cream",
      note: "A soothing cream that keeps his little bottom happy and protected",
      type: "item",
      maxReservations: null,
    },
    {
      id: "baby-wash",
      name: "Cetaphil Baby Wash & Shampoo",
      note: "Mild, tear-free bath time, from head to toe.",
      type: "item",
      maxReservations: null,
    },
    {
      id: "money",
      name: "Monetary gifts",
      note: "No amount is expected. Whatever you give will go toward Elijah's needs, and a note in your card is just as dear.",
      type: "money",
      maxReservations: null,
    },
  ],

  /* ---------------------------------------------------------------------
     10. MUSIC
     Put an mp3 (or m4a) in assets/, e.g. "assets/music/lullaby.mp3".
     Leave src empty to hide music and the sound button entirely.
     Music only ever starts after the guest taps the envelope.
     --------------------------------------------------------------------- */
  music: {
    src: "", // TODO e.g. "assets/music/lullaby.mp3"
    title: "", // TODO e.g. "A quiet lullaby"
  },

  /* ---------------------------------------------------------------------
     11. BACKEND
     Paste your Google Apps Script web app URL here after following README.md.
     While this is empty, the site runs in MOCK MODE: RSVPs and reservations
     are stored in the guest's own browser (localStorage) and a small
     "Preview mode" banner appears. Perfect for testing the whole flow.
     --------------------------------------------------------------------- */
  backendUrl: "https://script.google.com/macros/s/AKfycbwQbOISpbYvgl3OYSvpUFYWjDA8G3Iq3PqCj-BGRknSBuoy6cpmcWqUfo7s7dGr7xZdBQ/exec", // TODO e.g. "https://script.google.com/macros/s/AKfy.../exec"

  /* ---------------------------------------------------------------------
     12. LINK PREVIEWS (Messenger, Viber, WhatsApp)
     For a working preview, `image` must be a full https URL to a JPG/PNG
     (1200x630). Vercel gives you a domain like https://elijah-baptism.vercel.app.
     Also update the same tags near the top of index.html.
     --------------------------------------------------------------------- */
  share: {
    title: "Elijah's Baptism · 08 December 2026",
    description:
      "We're celebrating Elijah's baptism, and we'd love you to be there.",
    image: "https://elijah-baptism.vercel.app/assets/og-image.jpg",
    url: "https://elijah-baptism.vercel.app/",
  },

  /* ---------------------------------------------------------------------
     13. COPY
     Every visible string lives here. {name}, {date}, {gift}, {left} and
     {total} are filled in automatically — keep the curly braces.
     --------------------------------------------------------------------- */
  copy: {
    skipLink: "Skip to the invitation",
    documentTitle: "Elijah's Baptism · 08 December 2026",

    // Envelope cover
    coverScript: "We saved you a seat",
    coverPrompt: "Tap to open",
    coverHint: "For Elijah's baptism",
    coverDate: "08 December 2026",
    envelopeCardScript: "Our little one",
    swatchesLabel: "Suggested colours",

    // Hero
    heroScript: "Come celebrate with us!",
    heroCaption: "Our Elijah",
    heroDateLabel: "Save the date",

    // Countdown
    countdownHeading: "Counting the days until we celebrate",
    countdownUnits: { days: "Days", hours: "Hours", minutes: "Minutes", seconds: "Seconds" },
    countdownPast: "Today is the day. Thank you for being part of it.",

    // Ceremony
    detailsHeading: "Where we'll be",
    dateLabel: "When",
    timeLabel: "Time",
    ceremonyLabel: "The church",
    directionsLabel: "Get directions",
    ceremonyCaption: "The church",

    // Reception
    receptionHeading: "Afterwards, come eat with us",
    receptionTimeLabel: "Reception",
    receptionPlaceLabel: "Where",
    receptionMapsLabel: "Open in Maps",

    // Dress code
    dressHeading: "Wear your favorite shades of brown or blue",
    dressNoteLabel: "A little colour inspiration",

    // Godparents
    godparentsHeading: "Meet Elijah's godparents",
    godparentsIntro:
      "These are the people who will promise to help guide Elijah as he grows. We are so glad he will have them.",
    godparentsPhotoAlt: "A quiet portrait of Elijah.",
    godparentsPhotoCaption: "Our boy",
    ninongGroup: "Ninong",
    ninangGroup: "Ninang",
    godparentRoleLabel: "Godparent",

    // RSVP
    rsvpHeading: "Will you join us?",
    rsvpIntro:
      "Tell us if you can come and we'll save you a place. A reply by {deadline} helps us plan.",
    deadlineNotice:
      "The reply date has passed, but we'd still love to hear from you.",
    nameLabel: "Your name",
    namePlaceholder: "First and last name",
    attendingLabel: "Can you join us?",
    attendingYes: "Yes, I'll be there",
    attendingNo: "Sorry, I can't make it",
    guestsLabel: "How many of you, including yourself?",
    messageLabel: "A note for the family (optional)",
    messagePlaceholder: "Anything you'd like us to know…",
    submitLabel: "Send your reply",
    submittingLabel: "Sending…",
    rsvpThanksTitle: "Thank you, {name}.",
    rsvpThanksYes:
      "Your reply is with us, and we can't wait to see you. Your place is saved.",
    rsvpThanksNo:
      "Thank you for letting us know. You'll be missed, and we'll keep you in our thoughts that day.",
    rsvpReturningNote: "It looks like your reply already reached us — thank you.",
    giftOptIn: "I'd still like to send a gift",
    formInvalid: "Please check the highlighted fields.",
    networkError: "We couldn't reach the reply desk. Please check your connection and try again.",
    retryLabel: "Try again",
    nameError: "Please enter your full name (2–80 characters).",
    attendingError: "Please choose whether you can join us.",
    guestsError: "Please choose between 1 and {max} guests.",
    messageError: "Please keep your note under 500 characters.",

    // Gift registry
    registryHeading: "A little something for Elijah",
    registryIntro:
      "If you'd like to give Elijah something, here are some ideas. Please don't feel you have to — coming is plenty.",
    registryNote:
      "",
    refreshLabel: "Refresh availability",
    reserveLabel: "Choose this gift",
    reservedLabel: "Reserved — thank you",
    claimedLabel: "Fully claimed",
    availableLabel: "{left} of {total} still available",
    unlimitedLabel: "Available to reserve",
    lastOneLabel: "One left",
    moneyAvailableLabel: "Any amount welcome",
    moneyTag: "A monetary gift",
    loadingLabel: "Checking what's still available…",
    dialogEyebrow: "One more thing",
    dialogTitle: "Reserve this gift?",
    dialogBody: "We'll add your name beside “{gift}” so no one else chooses the same one.",
    dialogConfirm: "Yes, reserve it",
    dialogCancel: "Not yet",
    dialogSubmitting: "Reserving…",
    dialogThanksTitle: "Thank you.",
    dialogThanksBody: "Your name is beside “{gift}”. That's all you need to do — truly.",
    dialogClose: "Close",
    giftFullMessage: "Someone just claimed the last one, please pick another.",
    giftAlreadyMessage: "This one is already yours — thank you.",
    giftError: "We couldn't save your choice just now. Please try again.",

    // Photos fallback
    photoPlaceholder: "A photo of Elijah will live here",

    // Footer
    footerThanks:
      "Thank you for being part of Elijah's day — for the prayers, the company, and the love you have already given him.",
    footerScript: "With love, the Andeza family",
    footerSmall: "Elijah Harper A. Andeza · Baptism · 2026",

    // Misc
    openLabel: "Open the invitation", // the name and date are added automatically
    soundOnLabel: "Mute music",
    soundOffLabel: "Play music",
    mockBanner: "Preview mode — replies are saved in this browser only.",
    noscript: "This invitation needs JavaScript to open and to send your reply.",
  },
};
