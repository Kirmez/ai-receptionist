// Admin dashboard UI translations. Separate from businesses.default_language,
// which controls what language the AI receptionist replies to clients in —
// this is a per-admin-account preference for the dashboard's own interface
// (business_members.ui_language). The pre-login screen isn't covered: there's
// no account yet to key a preference off of.

export type Locale = "en" | "es";

export const LOCALES: { value: Locale; label: string }[] = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
];

export type Dictionary = {
  common: {
    save: string;
    saving: string;
    add: string;
    adding: string;
    edit: string;
    delete: string;
    cancel: string;
    open: string;
  };
  needsHuman: {
    label: string;
    reasons: {
      photo: string;
      takeover: string;
      customer_request: string;
      ai_unsure: string;
      complaint: string;
    };
    bannerTitle: string;
    bannerHelp: {
      photo: string;
      takeover: string;
      customer_request: string;
      ai_unsure: string;
      complaint: string;
    };
    waiting: (duration: string) => string;
    filterAll: string;
    filterNeedsHuman: (count: number) => string;
    emptyFiltered: string;
    markResolved: string;
    resolving: string;
    couldNotResolve: string;
    navCountLabel: (count: number) => string;
  };
  nav: {
    leads: string;
    appointments: string;
    conversations: string;
    chats: string;
    settings: string;
    logout: string;
  };
  leads: {
    title: string;
    description: string;
    columns: {
      name: string;
      phone: string;
      email: string;
      service: string;
      preferredDate: string;
      status: string;
      created: string;
      action: string;
    };
    newInquiry: string;
    empty: string;
    loadError: string;
    updateStatusError: string;
    book: string;
  };
  appointments: {
    title: string;
    description: string;
    columns: {
      client: string;
      conversation: string;
      phone: string;
      service: string;
      date: string;
      time: string;
      duration: string;
      startsAt: string;
      status: string;
      calendar: string;
      created: string;
    };
    openConversation: string;
    openInCalendar: string;
    empty: string;
    loadError: string;
    updateStatusError: string;
    today: string;
    tomorrow: string;
    yesterday: string;
  };
  conversations: {
    title: string;
    description: string;
    columns: {
      lead: string;
      phone: string;
      service: string;
      channel: string;
      status: string;
      lastActivity: string;
      action: string;
    };
    newVisitor: string;
    websiteVisitor: string;
    instagramUser: string;
    searchPlaceholder: string;
    searchButton: string;
    clearSearch: string;
    noSearchResults: (query: string) => string;
    noMessagesYet: string;
    empty: string;
    loadError: string;
    open: string;
  };
  conversationDetail: {
    anonymous: string;
    channelDescription: (channelLabel: string) => string;
    couldNotLoad: string;
    phoneLabel: string;
    serviceLabel: string;
    noMessagesYet: string;
    aiActive: string;
    humanInControl: string;
    takeOver: string;
    handBackToAi: string;
    updating: string;
    replyPlaceholder: string;
    send: string;
    sending: string;
    couldNotUpdateTakeover: string;
    couldNotSendReply: string;
    photoAlt: string;
    photoUnavailable: string;
    closePhoto: string;
    couldNotUpdateStatus: string;
  };
  channels: {
    website: string;
    whatsapp: string;
    instagram: string;
    unknown: string;
  };
  leadStatus: {
    new: string;
    contacted: string;
    booked: string;
    cancelled: string;
    completed: string;
  };
  appointmentStatus: {
    pending: string;
    confirmed: string;
    cancelled: string;
    completed: string;
    noShow: string;
  };
  conversationStatus: {
    open: string;
    handled: string;
    closed: string;
  };
  settings: {
    title: string;
    description: string;
    loadError: string;
    account: string;
    signedInTo: (name: string) => string;
    dashboardLanguage: string;
  };
  photoHandoff: {
    heading: string;
    enabledSubtitle: string;
    disabledSubtitle: string;
    enabledLabel: string;
    enabledHelp: string;
    messageLabel: string;
    messageHelp: string;
    messagePlaceholder: string;
    save: string;
    savedAlert: string;
    saveErrorAlert: string;
  };
  businessForm: {
    heading: string;
    namePlaceholder: string;
    locationPlaceholder: string;
    phonePlaceholder: string;
    emailPlaceholder: string;
    websitePlaceholder: string;
    workingHoursNote: string;
    aiReplyLanguageLabel: string;
    languageSpanish: string;
    languageEnglish: string;
    languageRussian: string;
    slotInterval: string;
    bookingEnabledLabel: string;
    bookingEnabledHelp: string;
    saveSettings: string;
    savedAlert: string;
    saveErrorAlert: string;
  };
  workingHours: {
    heading: string;
    days: {
      monday: string;
      tuesday: string;
      wednesday: string;
      thursday: string;
      friday: string;
      saturday: string;
      sunday: string;
    };
    openLabel: string;
    save: string;
    savedAlert: string;
    saveErrorAlert: string;
  };
  availableSlots: {
    heading: string;
    loadSlots: string;
    loading: string;
  };
  services: {
    heading: string;
    description: string;
    count: (count: number) => string;
    namePlaceholder: string;
    pricePlaceholder: string;
    durationPlaceholder: string;
    categoryPlaceholder: string;
    includesDescriptionPlaceholder: string;
    includesDescriptionLabel: string;
    addService: string;
    empty: string;
    noPriceSet: string;
    confirmDelete: string;
    createError: string;
    updateError: string;
    deleteError: string;
    bulkHeading: string;
    bulkInstructions: string;
    preview: string;
    missingName: string;
    rowsValid: (valid: number, total: number) => string;
    importButton: (count: number) => string;
    importing: string;
    importError: string;
    priceVariesByZone: string;
    addVariant: string;
    variantNamePlaceholder: string;
    confirmDeleteVariant: string;
    variantCreateError: string;
    variantUpdateError: string;
    variantDeleteError: string;
  };
  faqs: {
    heading: string;
    count: (count: number) => string;
    questionPlaceholder: string;
    answerPlaceholder: string;
    addFaq: string;
    empty: string;
    confirmDelete: string;
    createError: string;
    updateError: string;
    deleteError: string;
  };
  closedDates: {
    heading: string;
    description: string;
    upcomingCount: (count: number) => string;
    reasonPlaceholder: string;
    addClosedDate: string;
    empty: string;
    confirmDelete: string;
    createError: string;
    deleteError: string;
    pastDateError: string;
    duplicateError: string;
  };
  instagram: {
    heading: string;
    description: string;
    connect: string;
    connectedAs: (username: string) => string;
    disconnect: string;
    disconnecting: string;
    confirmDisconnect: string;
    disconnectError: string;
    connectedSuccess: string;
    errors: {
      denied: string;
      invalidState: string;
      config: string;
      tokenExchange: string;
      profileFetch: string;
      saveFailed: string;
      unknown: string;
    };
  };
  whatsapp: {
    heading: string;
    connectedDescription: string;
    notConnectedTitle: string;
    notConnectedDescription: string;
  };
  googleCalendar: {
    heading: string;
    description: string;
    connectedLabel: string;
    label: string;
    placeholder: string;
    help: string;
    save: string;
    savedAlert: string;
    saveErrorAlert: string;
    remove: string;
    confirmRemove: string;
  };
  setupChecklist: {
    heading: string;
    description: string;
    allCompleteMessage: string;
    dismiss: string;
    items: {
      servicesAdded: string;
      workingHoursSet: string;
      whatsappConnected: string;
      instagramConnected: string;
      calendarConnected: string;
    };
  };
  appointmentBooking: {
    book: string;
    checkAvailability: string;
    checking: string;
    save: string;
    saving: string;
    cancel: string;
    missingDateTime: string;
    bookError: string;
  };
  calendarSync: {
    synced: string;
    confirmFirst: string;
    sync: string;
    syncing: string;
    cancelSync: string;
    cancellingSync: string;
    confirmCancelSync: string;
    cancelledWithCalendarWarning: string;
  };
  promotions: {
    heading: string;
    description: string;
    count: (count: number) => string;
    namePlaceholder: string;
    servicePlaceholder: string;
    allServicesOption: string;
    discountTypePercentage: string;
    discountTypeFixed: string;
    discountValuePlaceholder: string;
    startsAtLabel: string;
    endsAtLabel: string;
    addPromotion: string;
    empty: string;
    statusActive: string;
    statusUpcoming: string;
    statusExpired: string;
    statusInactive: string;
    activate: string;
    deactivate: string;
    confirmDeactivate: string;
    createError: string;
    updateError: string;
    invalidDateRangeError: string;
  };
};

const en: Dictionary = {
  common: {
    save: "Save",
    saving: "Saving...",
    add: "Add",
    adding: "Adding...",
    edit: "Edit",
    delete: "Delete",
    cancel: "Cancel",
    open: "Open",
  },
  needsHuman: {
    label: "Needs human",
    reasons: {
      photo: "Photo",
      takeover: "Taken over",
      customer_request: "Wants a person",
      ai_unsure: "AI unsure",
      complaint: "Complaint",
    },
    bannerTitle: "🔴 Needs human",
    bannerHelp: {
      photo: "The customer sent a photo for your team to review. The AI is paused.",
      takeover: "A team member took over this conversation. The AI is paused.",
      customer_request: "The customer asked to talk to a person. The AI told them a team member will reply soon and is now paused.",
      ai_unsure: "The AI couldn't answer a question from your business information. Check whether you need to step in.",
      complaint: "The customer seems upset or is complaining. Check whether you need to step in.",
    },
    waiting: (duration) => `waiting ${duration}`,
    filterAll: "All",
    filterNeedsHuman: (count) => `Needs human (${count})`,
    emptyFiltered: "No conversations are waiting for a person.",
    markResolved: "Mark as resolved",
    resolving: "Resolving…",
    couldNotResolve: "Could not mark the conversation as resolved.",
    navCountLabel: (count) =>
      count === 1 ? "1 conversation needs a person" : `${count} conversations need a person`,
  },
  nav: {
    leads: "Leads",
    appointments: "Appointments",
    conversations: "Conversations",
    chats: "Chats",
    settings: "Settings",
    logout: "Logout",
  },
  leads: {
    title: "Leads",
    description: "Saved website chat leads.",
    columns: {
      name: "Name",
      phone: "Phone",
      email: "Email",
      service: "Service",
      preferredDate: "Preferred date",
      status: "Status",
      created: "Created",
      action: "Action",
    },
    newInquiry: "New inquiry",
    empty: "No leads yet.",
    loadError: "Could not load leads.",
    updateStatusError: "Could not update lead status.",
    book: "Book",
  },
  appointments: {
    title: "Appointments",
    description: "Booked appointments from website chat leads.",
    columns: {
      client: "Client",
      conversation: "Conversation",
      phone: "Phone",
      service: "Service",
      date: "Date",
      time: "Time",
      duration: "Duration",
      startsAt: "Starts at",
      status: "Status",
      calendar: "Calendar",
      created: "Created",
    },
    openConversation: "Open conversation",
    openInCalendar: "Open in Calendar",
    empty: "No appointments yet.",
    loadError: "Could not load appointments.",
    updateStatusError: "Could not update appointment status.",
    today: "Today",
    tomorrow: "Tomorrow",
    yesterday: "Yesterday",
  },
  conversations: {
    title: "Conversations",
    description: "Website, WhatsApp and Instagram conversations.",
    columns: {
      lead: "Lead",
      phone: "Phone",
      service: "Service",
      channel: "Channel",
      status: "Status",
      lastActivity: "Last activity",
      action: "Action",
    },
    newVisitor: "New visitor",
    websiteVisitor: "Website visitor",
    instagramUser: "Instagram user",
    searchPlaceholder: "Search by name, phone or @username",
    searchButton: "Search",
    clearSearch: "Clear",
    noSearchResults: (query) => `No conversations match "${query}".`,
    noMessagesYet: "No messages yet.",
    empty: "No conversations yet.",
    loadError: "Could not load conversations.",
    open: "Open",
  },
  conversationDetail: {
    anonymous: "Anonymous conversation",
    channelDescription: (channelLabel) => `${channelLabel} conversation`,
    couldNotLoad: "Could not load conversation.",
    phoneLabel: "Phone",
    serviceLabel: "Service",
    noMessagesYet: "No messages yet.",
    aiActive: "🤖 AI is active",
    humanInControl: "🧑 Human is in control",
    takeOver: "Take over",
    handBackToAi: "Hand back to AI",
    updating: "Updating...",
    replyPlaceholder: "Type a manual reply to send to the patient...",
    send: "Send",
    sending: "Sending...",
    couldNotUpdateTakeover: "Could not update takeover state.",
    couldNotSendReply: "Could not send reply.",
    photoAlt: "Photo sent by the customer",
    photoUnavailable: "📷 Photo received, but it could not be downloaded. Ask the customer to send it again.",
    closePhoto: "Close",
    couldNotUpdateStatus: "Could not update conversation status.",
  },
  channels: {
    website: "Website",
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    unknown: "Unknown",
  },
  leadStatus: {
    new: "New",
    contacted: "Contacted",
    booked: "Booked",
    cancelled: "Cancelled",
    completed: "Completed",
  },
  appointmentStatus: {
    pending: "Pending",
    confirmed: "Confirmed",
    cancelled: "Cancelled",
    completed: "Completed",
    noShow: "No-show",
  },
  conversationStatus: {
    open: "Open",
    handled: "Handled",
    closed: "Closed",
  },
  settings: {
    title: "Settings",
    description: "Manage business profile used by the AI receptionist.",
    loadError: "Could not load business settings.",
    account: "Account",
    signedInTo: (name) => `Signed in to ${name}`,
    dashboardLanguage: "Dashboard language",
  },
  photoHandoff: {
    heading: "Photo hand-off",
    enabledSubtitle: "On — photos go to your team",
    disabledSubtitle: "Off",
    enabledLabel: "Hand photos to a human",
    enabledHelp:
      "When a customer sends a photo, the AI replies once saying it is an automated assistant and that a professional will review it, then pauses so your team can answer from Conversations. The AI never looks at or comments on photos.",
    messageLabel: "Custom confirmation message (optional)",
    messageHelp:
      "Sent exactly as written (if it's the first reply, after the AI introduces itself). Leave empty to use the default message, adapted to your business and translated to the customer's language.",
    messagePlaceholder:
      "Gracias por la foto. Soy un asistente virtual, no un profesional, así que no puedo valorarla. Un miembro de nuestro equipo la revisará y te dará su valoración lo antes posible.",
    save: "Save",
    savedAlert: "Photo hand-off settings saved.",
    saveErrorAlert: "Could not save photo hand-off settings.",
  },
  businessForm: {
    heading: "Business info",
    namePlaceholder: "Business name",
    locationPlaceholder: "Location",
    phonePlaceholder: "Phone",
    emailPlaceholder: "Email",
    websitePlaceholder: "Website",
    workingHoursNote:
      "Opening hours shown to the AI assistant are generated automatically from the weekly working hours below — no separate field needed.",
    aiReplyLanguageLabel: "AI reply language",
    languageSpanish: "Spanish",
    languageEnglish: "English",
    languageRussian: "Russian",
    slotInterval: "Slot interval",
    bookingEnabledLabel: "AI books appointments",
    bookingEnabledHelp:
      "When off, the AI only explains the business and answers questions — it never proposes dates or books anything, and invites customers to send a photo so the team can reply with a quote.",
    saveSettings: "Save settings",
    savedAlert: "Business settings saved.",
    saveErrorAlert: "Could not save business settings.",
  },
  workingHours: {
    heading: "Weekly working hours",
    days: {
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      friday: "Friday",
      saturday: "Saturday",
      sunday: "Sunday",
    },
    openLabel: "Open",
    save: "Save working hours",
    savedAlert: "Working hours saved.",
    saveErrorAlert: "Could not save working hours.",
  },
  availableSlots: {
    heading: "Available slots tester",
    loadSlots: "Load slots",
    loading: "Loading...",
  },
  services: {
    heading: "Services & pricing",
    description:
      "The AI receptionist quotes prices and durations from this list — keep it up to date instead of relying on FAQ text.",
    count: (count) => `${count} service${count === 1 ? "" : "s"}`,
    namePlaceholder: "Service name",
    pricePlaceholder: "Price (e.g. 200)",
    durationPlaceholder: "Duration (minutes)",
    categoryPlaceholder: "Category (optional)",
    includesDescriptionPlaceholder:
      "What's included? (optional, for bundles — e.g. Includes: Forehead, Frown lines, Crow's feet)",
    includesDescriptionLabel: "Includes",
    addService: "Add service",
    empty: "No services yet.",
    noPriceSet: "No price/duration set",
    confirmDelete: "Delete this service?",
    createError: "Could not create service.",
    updateError: "Could not update service.",
    deleteError: "Could not delete service.",
    bulkHeading: "Bulk import",
    bulkInstructions:
      "Paste one service per line: Name, Price, Duration (minutes)[, Category]. Comma or tab separated.",
    preview: "Preview",
    missingName: "missing name",
    rowsValid: (valid, total) =>
      `${valid} of ${total} row${total === 1 ? "" : "s"} look valid.`,
    importButton: (count) => `Import ${count} service${count === 1 ? "" : "s"}`,
    importing: "Importing...",
    importError: "Could not import services.",
    priceVariesByZone: "Price varies by zone/option",
    addVariant: "+ Add variant",
    variantNamePlaceholder: "Zone/option name (e.g. Entrecejo)",
    confirmDeleteVariant: "Delete this variant?",
    variantCreateError: "Could not create variant.",
    variantUpdateError: "Could not update variant.",
    variantDeleteError: "Could not delete variant.",
  },
  faqs: {
    heading: "FAQs",
    count: (count) => `${count} FAQ${count === 1 ? "" : "s"}`,
    questionPlaceholder: "Question",
    answerPlaceholder: "Answer",
    addFaq: "Add FAQ",
    empty: "No FAQs yet.",
    confirmDelete: "Delete this FAQ?",
    createError: "Could not create FAQ.",
    updateError: "Could not update FAQ.",
    deleteError: "Could not delete FAQ.",
  },
  closedDates: {
    heading: "Closed dates",
    description:
      "Mark specific days as closed (holidays, vacation, etc.) on top of your regular weekly hours. The AI will never book an appointment on these days.",
    upcomingCount: (count) => `${count} upcoming`,
    reasonPlaceholder: "Reason (optional), e.g. Christmas",
    addClosedDate: "Add closed date",
    empty: "No upcoming closed dates.",
    confirmDelete: "Remove this closed date?",
    createError: "Could not add closed date.",
    deleteError: "Could not remove closed date.",
    pastDateError: "Please choose a date in the future.",
    duplicateError: "This date is already marked as closed.",
  },
  instagram: {
    heading: "Instagram",
    description:
      "Connect your Instagram Business account so the AI receptionist can reply to Instagram DMs.",
    connect: "Connect Instagram",
    connectedAs: (username) => `Connected as @${username}`,
    disconnect: "Disconnect",
    disconnecting: "Disconnecting...",
    confirmDisconnect:
      "Disconnect Instagram? The AI receptionist will stop replying to Instagram DMs until you reconnect.",
    disconnectError: "Could not disconnect Instagram.",
    connectedSuccess: "Instagram account connected.",
    errors: {
      denied: "Instagram authorization was cancelled.",
      invalidState:
        "Instagram connection request expired or is invalid. Please try again.",
      config: "Instagram connection isn't configured yet.",
      tokenExchange:
        "Could not verify the Instagram connection. Please try again.",
      profileFetch:
        "Connected to Instagram, but couldn't load the account details.",
      saveFailed: "Could not save the Instagram connection. Please try again.",
      unknown: "Something went wrong connecting Instagram.",
    },
  },
  whatsapp: {
    heading: "WhatsApp",
    connectedDescription:
      "Your AI receptionist is live on WhatsApp and replying to messages automatically.",
    notConnectedTitle: "Not connected yet",
    notConnectedDescription:
      "WhatsApp is set up by the Airila team, not a self-serve connection — contact us to get your WhatsApp number wired up so the AI receptionist can reply there too.",
  },
  googleCalendar: {
    heading: "Google Calendar",
    description:
      "Connect your Google Calendar so appointments booked by the AI receptionist sync automatically — no double-checking a separate booking list.",
    connectedLabel: "Connected",
    label: "Google Calendar ID",
    placeholder: "e.g. your-clinic@group.calendar.google.com",
    help: "Make sure the shared service account is invited to this calendar.",
    save: "Save",
    savedAlert: "Google Calendar connected.",
    saveErrorAlert: "Could not save the Google Calendar ID.",
    remove: "Remove",
    confirmRemove:
      "Remove this Google Calendar connection? Appointments will stop syncing until you reconnect.",
  },
  setupChecklist: {
    heading: "Setup checklist",
    description: "Get fully set up so your AI receptionist can do its job.",
    allCompleteMessage: "✓ All set up!",
    dismiss: "Dismiss",
    items: {
      servicesAdded: "Add your services or FAQs",
      workingHoursSet: "Set your weekly working hours",
      whatsappConnected: "Connect WhatsApp",
      instagramConnected: "Connect Instagram",
      calendarConnected: "Connect Google Calendar",
    },
  },
  appointmentBooking: {
    book: "Book",
    checkAvailability: "Check availability",
    checking: "Checking...",
    save: "Save",
    saving: "Saving...",
    cancel: "Cancel",
    missingDateTime: "Date and time are required.",
    bookError: "Could not book appointment.",
  },
  calendarSync: {
    synced: "Synced",
    confirmFirst: "Confirm first",
    sync: "Sync Calendar",
    syncing: "Syncing...",
    cancelSync: "Cancel",
    cancellingSync: "Cancelling...",
    confirmCancelSync:
      "Cancel this appointment and remove it from Google Calendar?",
    cancelledWithCalendarWarning:
      "This appointment is synced with Google Calendar. Use the Cancel button to remove it from calendar and cancel it.",
  },
  promotions: {
    heading: "Promotions",
    description:
      "Run a time-limited discount on one service or your whole catalog — the AI mentions it and quotes the discounted price automatically while it's active.",
    count: (count) => `${count} promotion${count === 1 ? "" : "s"}`,
    namePlaceholder: "Promotion name (e.g. Summer sale)",
    servicePlaceholder: "Service",
    allServicesOption: "All services",
    discountTypePercentage: "Percentage off",
    discountTypeFixed: "Fixed amount off",
    discountValuePlaceholder: "Discount value",
    startsAtLabel: "Starts",
    endsAtLabel: "Ends",
    addPromotion: "Add promotion",
    empty: "No promotions yet.",
    statusActive: "Active now",
    statusUpcoming: "Upcoming",
    statusExpired: "Expired",
    statusInactive: "Deactivated",
    activate: "Activate",
    deactivate: "Deactivate",
    confirmDeactivate: "Deactivate this promotion? The AI will stop applying it immediately.",
    createError: "Could not create promotion.",
    updateError: "Could not update promotion.",
    invalidDateRangeError: "The end date must be on or after the start date.",
  },
};

const es: Dictionary = {
  common: {
    save: "Guardar",
    saving: "Guardando...",
    add: "Añadir",
    adding: "Añadiendo...",
    edit: "Editar",
    delete: "Eliminar",
    cancel: "Cancelar",
    open: "Abrir",
  },
  needsHuman: {
    label: "Necesita persona",
    reasons: {
      photo: "Foto",
      takeover: "Intervenida",
      customer_request: "Quiere una persona",
      ai_unsure: "IA sin respuesta",
      complaint: "Queja",
    },
    bannerTitle: "🔴 Necesita persona",
    bannerHelp: {
      photo: "El cliente ha enviado una foto para que tu equipo la revise. La IA está en pausa.",
      takeover: "Un miembro del equipo ha tomado el control de esta conversación. La IA está en pausa.",
      customer_request: "El cliente ha pedido hablar con una persona. La IA le ha dicho que alguien del equipo responderá pronto y ahora está en pausa.",
      ai_unsure: "La IA no ha podido responder una pregunta con la información de tu negocio. Revisa si necesitas intervenir.",
      complaint: "El cliente parece molesto o se está quejando. Revisa si necesitas intervenir.",
    },
    waiting: (duration) => `esperando ${duration}`,
    filterAll: "Todas",
    filterNeedsHuman: (count) => `Necesitan persona (${count})`,
    emptyFiltered: "Ninguna conversación está esperando a una persona.",
    markResolved: "Marcar como resuelta",
    resolving: "Resolviendo…",
    couldNotResolve: "No se pudo marcar la conversación como resuelta.",
    navCountLabel: (count) =>
      count === 1 ? "1 conversación necesita una persona" : `${count} conversaciones necesitan una persona`,
  },
  nav: {
    leads: "Contactos",
    appointments: "Citas",
    conversations: "Conversaciones",
    chats: "Chats",
    settings: "Ajustes",
    logout: "Cerrar sesión",
  },
  leads: {
    title: "Contacts",
    description: "Contactos guardados desde el chat de la web.",
    columns: {
      name: "Nombre",
      phone: "Teléfono",
      email: "Email",
      service: "Servicio",
      preferredDate: "Fecha preferida",
      status: "Estado",
      created: "Creado",
      action: "Acción",
    },
    newInquiry: "Nueva consulta",
    empty: "Todavía no hay contactos.",
    loadError: "No se pudieron cargar los contactos.",
    updateStatusError: "No se pudo actualizar el estado del contacto.",
    book: "Reservar",
  },
  appointments: {
    title: "Citas",
    description: "Citas reservadas a partir de contactos del chat de la web.",
    columns: {
      client: "Cliente",
      conversation: "Conversación",
      phone: "Teléfono",
      service: "Servicio",
      date: "Fecha",
      time: "Hora",
      duration: "Duración",
      startsAt: "Comienza",
      status: "Estado",
      calendar: "Calendario",
      created: "Creado",
    },
    openConversation: "Ver conversación",
    openInCalendar: "Abrir en Calendar",
    empty: "Todavía no hay citas.",
    loadError: "No se pudieron cargar las citas.",
    updateStatusError: "No se pudo actualizar el estado de la cita.",
    today: "Hoy",
    tomorrow: "Mañana",
    yesterday: "Ayer",
  },
  conversations: {
    title: "Conversaciones",
    description: "Conversaciones de la web, WhatsApp y Instagram.",
    columns: {
      lead: "Contacto",
      phone: "Teléfono",
      service: "Servicio",
      channel: "Canal",
      status: "Estado",
      lastActivity: "Última actividad",
      action: "Acción",
    },
    newVisitor: "Nuevo visitante",
    websiteVisitor: "Visitante web",
    instagramUser: "Usuario de Instagram",
    searchPlaceholder: "Buscar por nombre, teléfono o @usuario",
    searchButton: "Buscar",
    clearSearch: "Borrar",
    noSearchResults: (query) => `Ninguna conversación coincide con "${query}".`,
    noMessagesYet: "Todavía no hay mensajes.",
    empty: "Todavía no hay conversaciones.",
    loadError: "No se pudieron cargar las conversaciones.",
    open: "Abrir",
  },
  conversationDetail: {
    anonymous: "Conversación anónima",
    channelDescription: (channelLabel) => `Conversación de ${channelLabel}`,
    couldNotLoad: "No se pudo cargar la conversación.",
    phoneLabel: "Teléfono",
    serviceLabel: "Servicio",
    noMessagesYet: "Todavía no hay mensajes.",
    aiActive: "🤖 La IA está activa",
    humanInControl: "🧑 Control manual activado",
    takeOver: "Tomar el control",
    handBackToAi: "Devolver a la IA",
    updating: "Actualizando...",
    replyPlaceholder: "Escribe una respuesta manual para el paciente...",
    send: "Enviar",
    sending: "Enviando...",
    couldNotUpdateTakeover: "No se pudo actualizar el control de la conversación.",
    couldNotSendReply: "No se pudo enviar la respuesta.",
    photoAlt: "Foto enviada por el cliente",
    photoUnavailable: "📷 Foto recibida, pero no se pudo descargar. Pide al cliente que la vuelva a enviar.",
    closePhoto: "Cerrar",
    couldNotUpdateStatus: "No se pudo actualizar el estado de la conversación.",
  },
  channels: {
    website: "Web",
    whatsapp: "WhatsApp",
    instagram: "Instagram",
    unknown: "Desconocido",
  },
  leadStatus: {
    new: "Nuevo",
    contacted: "Contactado",
    booked: "Reservado",
    cancelled: "Cancelado",
    completed: "Completado",
  },
  appointmentStatus: {
    pending: "Pendiente",
    confirmed: "Confirmada",
    cancelled: "Cancelada",
    completed: "Completada",
    noShow: "No asistió",
  },
  conversationStatus: {
    open: "Abierta",
    handled: "Gestionada",
    closed: "Cerrada",
  },
  settings: {
    title: "Ajustes",
    description: "Gestiona el perfil del negocio que usa la IA receptionist.",
    loadError: "No se pudo cargar la configuración del negocio.",
    account: "Cuenta",
    signedInTo: (name) => `Sesión iniciada en ${name}`,
    dashboardLanguage: "Idioma del panel",
  },
  photoHandoff: {
    heading: "Fotos al equipo",
    enabledSubtitle: "Activado — las fotos pasan a tu equipo",
    disabledSubtitle: "Desactivado",
    enabledLabel: "Pasar las fotos a una persona",
    enabledHelp:
      "Cuando un cliente envía una foto, la IA responde una vez diciendo que es un asistente automático y que un profesional la revisará, y después se pausa para que tu equipo responda desde Conversaciones. La IA nunca mira ni comenta las fotos.",
    messageLabel: "Mensaje de confirmación personalizado (opcional)",
    messageHelp:
      "Se envía tal cual (si es la primera respuesta, después de que la IA se presente). Déjalo vacío para usar el mensaje por defecto, adaptado a tu negocio y traducido al idioma del cliente.",
    messagePlaceholder:
      "Gracias por la foto. Soy un asistente virtual, no un profesional, así que no puedo valorarla. Un miembro de nuestro equipo la revisará y te dará su valoración lo antes posible.",
    save: "Guardar",
    savedAlert: "Ajustes de fotos guardados.",
    saveErrorAlert: "No se pudieron guardar los ajustes de fotos.",
  },
  businessForm: {
    heading: "Información del negocio",
    namePlaceholder: "Nombre del negocio",
    locationPlaceholder: "Ubicación",
    phonePlaceholder: "Teléfono",
    emailPlaceholder: "Email",
    websitePlaceholder: "Sitio web",
    workingHoursNote:
      "El horario que ve la IA se genera automáticamente a partir del horario semanal de abajo — no hace falta un campo aparte.",
    aiReplyLanguageLabel: "Idioma de respuesta de la IA",
    languageSpanish: "Español",
    languageEnglish: "Inglés",
    languageRussian: "Ruso",
    slotInterval: "Intervalo de citas",
    bookingEnabledLabel: "La IA reserva citas",
    bookingEnabledHelp:
      "Si está desactivado, la IA solo explica el negocio y responde preguntas: nunca propone fechas ni reserva nada, e invita al cliente a enviar una foto para que el equipo responda con un presupuesto.",
    saveSettings: "Guardar ajustes",
    savedAlert: "Configuración del negocio guardada.",
    saveErrorAlert: "No se pudo guardar la configuración del negocio.",
  },
  workingHours: {
    heading: "Horario semanal",
    days: {
      monday: "Lunes",
      tuesday: "Martes",
      wednesday: "Miércoles",
      thursday: "Jueves",
      friday: "Viernes",
      saturday: "Sábado",
      sunday: "Domingo",
    },
    openLabel: "Abierto",
    save: "Guardar horario",
    savedAlert: "Horario guardado.",
    saveErrorAlert: "No se pudo guardar el horario.",
  },
  availableSlots: {
    heading: "Probador de horarios disponibles",
    loadSlots: "Buscar horarios",
    loading: "Cargando...",
  },
  services: {
    heading: "Servicios y precios",
    description:
      "La IA receptionist cotiza precios y duraciones a partir de esta lista — mantenla actualizada en vez de depender del texto de las FAQ.",
    count: (count) => `${count} servicio${count === 1 ? "" : "s"}`,
    namePlaceholder: "Nombre del servicio",
    pricePlaceholder: "Precio (p. ej. 200)",
    durationPlaceholder: "Duración (minutos)",
    categoryPlaceholder: "Categoría (opcional)",
    includesDescriptionPlaceholder:
      "¿Qué incluye? (opcional, para bonos/paquetes — ej. Incluye: Frente, Entrecejo, Patas de gallo)",
    includesDescriptionLabel: "Incluye",
    addService: "Añadir servicio",
    empty: "Todavía no hay servicios.",
    noPriceSet: "Sin precio/duración",
    confirmDelete: "¿Eliminar este servicio?",
    createError: "No se pudo crear el servicio.",
    updateError: "No se pudo actualizar el servicio.",
    deleteError: "No se pudo eliminar el servicio.",
    bulkHeading: "Importación masiva",
    bulkInstructions:
      "Pega un servicio por línea: Nombre, Precio, Duración (minutos)[, Categoría]. Separado por coma o tabulación.",
    preview: "Vista previa",
    missingName: "falta el nombre",
    rowsValid: (valid, total) =>
      `${valid} de ${total} fila${total === 1 ? "" : "s"} parece${total === 1 ? "" : "n"} válida${total === 1 ? "" : "s"}.`,
    importButton: (count) =>
      `Importar ${count} servicio${count === 1 ? "" : "s"}`,
    importing: "Importando...",
    importError: "No se pudieron importar los servicios.",
    priceVariesByZone: "El precio varía según la zona/opción",
    addVariant: "+ Añadir variante",
    variantNamePlaceholder: "Nombre de la zona/opción (p. ej. Entrecejo)",
    confirmDeleteVariant: "¿Eliminar esta variante?",
    variantCreateError: "No se pudo crear la variante.",
    variantUpdateError: "No se pudo actualizar la variante.",
    variantDeleteError: "No se pudo eliminar la variante.",
  },
  faqs: {
    heading: "Preguntas frecuentes",
    count: (count) => `${count} pregunta${count === 1 ? "" : "s"}`,
    questionPlaceholder: "Pregunta",
    answerPlaceholder: "Respuesta",
    addFaq: "Añadir pregunta",
    empty: "Todavía no hay preguntas frecuentes.",
    confirmDelete: "¿Eliminar esta pregunta?",
    createError: "No se pudo crear la pregunta.",
    updateError: "No se pudo actualizar la pregunta.",
    deleteError: "No se pudo eliminar la pregunta.",
  },
  closedDates: {
    heading: "Días cerrados",
    description:
      "Marca días concretos como cerrados (festivos, vacaciones, etc.) además de tu horario semanal habitual. La IA nunca reservará una cita en estos días.",
    upcomingCount: (count) => `${count} próximos`,
    reasonPlaceholder: "Motivo (opcional), ej. Navidad",
    addClosedDate: "Añadir día cerrado",
    empty: "No hay próximos días cerrados.",
    confirmDelete: "¿Eliminar este día cerrado?",
    createError: "No se pudo añadir el día cerrado.",
    deleteError: "No se pudo eliminar el día cerrado.",
    pastDateError: "Por favor elige una fecha futura.",
    duplicateError: "Esta fecha ya está marcada como cerrada.",
  },
  instagram: {
    heading: "Instagram",
    description:
      "Conecta tu cuenta de Instagram Business para que la IA receptionist pueda responder los DMs de Instagram.",
    connect: "Conectar Instagram",
    connectedAs: (username) => `Conectado como @${username}`,
    disconnect: "Desconectar",
    disconnecting: "Desconectando...",
    confirmDisconnect:
      "¿Desconectar Instagram? La IA dejará de responder los DMs de Instagram hasta que vuelvas a conectarlo.",
    disconnectError: "No se pudo desconectar Instagram.",
    connectedSuccess: "Cuenta de Instagram conectada.",
    errors: {
      denied: "Se canceló la autorización de Instagram.",
      invalidState:
        "La solicitud de conexión de Instagram caducó o no es válida. Inténtalo de nuevo.",
      config: "La conexión con Instagram todavía no está configurada.",
      tokenExchange:
        "No se pudo verificar la conexión con Instagram. Inténtalo de nuevo.",
      profileFetch:
        "Se conectó con Instagram, pero no se pudieron cargar los datos de la cuenta.",
      saveFailed:
        "No se pudo guardar la conexión con Instagram. Inténtalo de nuevo.",
      unknown: "Algo salió mal al conectar Instagram.",
    },
  },
  whatsapp: {
    heading: "WhatsApp",
    connectedDescription:
      "Tu recepcionista con IA ya está activa en WhatsApp y responde mensajes automáticamente.",
    notConnectedTitle: "Todavía no conectado",
    notConnectedDescription:
      "WhatsApp lo configura el equipo de Airila, no es una conexión autoservicio — contáctanos para activar tu número de WhatsApp y que la IA también responda ahí.",
  },
  googleCalendar: {
    heading: "Google Calendar",
    description:
      "Conecta tu Google Calendar para que las citas reservadas por la IA se sincronicen automáticamente — sin tener que revisar una lista aparte.",
    connectedLabel: "Conectado",
    label: "ID de Google Calendar",
    placeholder: "p. ej. tu-clinica@group.calendar.google.com",
    help: "Asegúrate de invitar a la cuenta de servicio compartida a este calendario.",
    save: "Guardar",
    savedAlert: "Google Calendar conectado.",
    saveErrorAlert: "No se pudo guardar el ID de Google Calendar.",
    remove: "Quitar",
    confirmRemove:
      "¿Quitar esta conexión de Google Calendar? Las citas dejarán de sincronizarse hasta que vuelvas a conectarlo.",
  },
  setupChecklist: {
    heading: "Lista de configuración",
    description: "Termina de configurar todo para que tu IA pueda hacer su trabajo.",
    allCompleteMessage: "✓ ¡Todo configurado!",
    dismiss: "Descartar",
    items: {
      servicesAdded: "Añade tus servicios o preguntas frecuentes",
      workingHoursSet: "Configura tu horario semanal",
      whatsappConnected: "Conecta WhatsApp",
      instagramConnected: "Conecta Instagram",
      calendarConnected: "Conecta Google Calendar",
    },
  },
  appointmentBooking: {
    book: "Reservar",
    checkAvailability: "Comprobar disponibilidad",
    checking: "Comprobando...",
    save: "Guardar",
    saving: "Guardando...",
    cancel: "Cancelar",
    missingDateTime: "La fecha y la hora son obligatorias.",
    bookError: "No se pudo reservar la cita.",
  },
  calendarSync: {
    synced: "Sincronizada",
    confirmFirst: "Confirma primero",
    sync: "Sincronizar con Calendar",
    syncing: "Sincronizando...",
    cancelSync: "Cancelar",
    cancellingSync: "Cancelando...",
    confirmCancelSync:
      "¿Cancelar esta cita y eliminarla de Google Calendar?",
    cancelledWithCalendarWarning:
      "Esta cita está sincronizada con Google Calendar. Usa el botón Cancelar para eliminarla del calendario y cancelarla.",
  },
  promotions: {
    heading: "Promociones",
    description:
      "Activa un descuento por tiempo limitado en un servicio o en todo el catálogo — la IA lo menciona y aplica el precio con descuento automáticamente mientras esté activo.",
    count: (count) => `${count} promoción${count === 1 ? "" : "es"}`,
    namePlaceholder: "Nombre de la promoción (p. ej. Oferta de verano)",
    servicePlaceholder: "Servicio",
    allServicesOption: "Todos los servicios",
    discountTypePercentage: "Descuento en porcentaje",
    discountTypeFixed: "Descuento en cantidad fija",
    discountValuePlaceholder: "Valor del descuento",
    startsAtLabel: "Empieza",
    endsAtLabel: "Termina",
    addPromotion: "Añadir promoción",
    empty: "Todavía no hay promociones.",
    statusActive: "Activa ahora",
    statusUpcoming: "Próximamente",
    statusExpired: "Caducada",
    statusInactive: "Desactivada",
    activate: "Activar",
    deactivate: "Desactivar",
    confirmDeactivate: "¿Desactivar esta promoción? La IA dejará de aplicarla inmediatamente.",
    createError: "No se pudo crear la promoción.",
    updateError: "No se pudo actualizar la promoción.",
    invalidDateRangeError: "La fecha de fin debe ser igual o posterior a la de inicio.",
  },
};

export const dictionaries: Record<Locale, Dictionary> = { en, es };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] || dictionaries.en;
}
