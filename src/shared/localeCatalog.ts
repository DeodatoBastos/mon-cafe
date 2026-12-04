export type LocaleId = "fr" | "en" | "pt" | "de" | "es";
export type LocalePreference = "auto" | LocaleId;

export interface DrinkCopy {
  readonly label: string;
  readonly subtitle: string;
}

export interface DrinkCopyMap {
  readonly "cafe-simple": DrinkCopy;
  readonly "cappuccino": DrinkCopy;
  readonly "double": DrinkCopy;
  readonly "creme": DrinkCopy;
  readonly "allonge": DrinkCopy;
  readonly "the": DrinkCopy;
  readonly "chocolat-chaud": DrinkCopy;
}

export interface LocaleBundle {
  readonly id: LocaleId;
  readonly code: string;
  readonly nativeName: string;
  readonly appTitle: string;
  readonly totalLabel: string;
  readonly totalPayLabel: string;
  readonly resetButton: string;
  readonly resetDialogTitle: string;
  readonly resetDialogBody: string;
  readonly cancelButton: string;
  readonly confirmButton: string;
  readonly languageDialogTitle: string;
  readonly languageAutoLabel: string;
  readonly languageButtonLabel: string;
  readonly pricesButtonLabel: string;
  readonly pricesDialogTitle: string;
  readonly resetPricesButton: string;
  readonly saveButton: string;
  readonly pricesSavedMessage: string;
  readonly closeLabel: string;
  readonly drinkListLabel: string;
  readonly totalSectionLabel: string;
  readonly syncServerLabel: string;
  readonly syncLocalLabel: string;
  readonly syncSuccessMessage: string;
  readonly syncOfflineMessage: string;
  readonly switchToDarkLabel: string;
  readonly switchToLightLabel: string;
  readonly themeDarkName: string;
  readonly themeLightName: string;
  readonly resetDoneMessage: string;
  readonly addDrinkPrefix: string;
  readonly removeDrinkPrefix: string;
  readonly totalWord: string;
  readonly themeWord: string;
  readonly drinks: DrinkCopyMap;
}

export const LOCALE_CATALOG: readonly LocaleBundle[] = [
  {
    id: "fr",
    code: "FR",
    nativeName: "Français",
    appTitle: "Mon Café",
    totalLabel: "Total servi",
    totalPayLabel: "À payer",
    resetButton: "Zéro",
    resetDialogTitle: "Remettre à zéro ?",
    resetDialogBody: "Tous les compteurs passeront à 0.",
    cancelButton: "Annuler",
    confirmButton: "Confirmer",
    languageDialogTitle: "Langue",
    languageAutoLabel: "Automatique (système)",
    languageButtonLabel: "Changer la langue",
    pricesButtonLabel: "Modifier les tarifs",
    pricesDialogTitle: "Tarifs (€)",
    resetPricesButton: "Par défaut",
    saveButton: "Enregistrer",
    pricesSavedMessage: "Tarifs mis à jour.",
    closeLabel: "Fermer",
    drinkListLabel: "Liste des boissons",
    totalSectionLabel: "Total des boissons",
    syncServerLabel: "Synchronisé avec le serveur — actualiser",
    syncLocalLabel: "Mémoire locale — synchroniser",
    syncSuccessMessage: "Compteurs synchronisés.",
    syncOfflineMessage: "Serveur inaccessible, mémoire locale active.",
    switchToDarkLabel: "Passer au thème sombre",
    switchToLightLabel: "Passer au thème clair",
    themeDarkName: "Espresso Noir",
    themeLightName: "Bistrot Parisien",
    resetDoneMessage: "Tous les compteurs ont été remis à zéro.",
    addDrinkPrefix: "Ajouter",
    removeDrinkPrefix: "Retirer",
    totalWord: "Total",
    themeWord: "Thème",
    drinks: {
      "cafe-simple": { label: "Café simple", subtitle: "Espresso court" },
      "cappuccino": { label: "Cappuccino", subtitle: "Mousse de lait" },
      "double": { label: "Double", subtitle: "Double espresso" },
      "creme": { label: "Crème", subtitle: "Café au lait" },
      "allonge": { label: "Allongé", subtitle: "Espresso long" },
      "the": { label: "Thé", subtitle: "Infusion chaude" },
      "chocolat-chaud": { label: "Chocolat chaud", subtitle: "Cacao et lait" }
    }
  },
  {
    id: "en",
    code: "EN",
    nativeName: "English",
    appTitle: "Mon Café",
    totalLabel: "Total served",
    totalPayLabel: "To pay",
    resetButton: "Reset",
    resetDialogTitle: "Reset counts?",
    resetDialogBody: "All counters will be set to 0.",
    cancelButton: "Cancel",
    confirmButton: "Confirm",
    languageDialogTitle: "Language",
    languageAutoLabel: "Automatic (system)",
    languageButtonLabel: "Change language",
    pricesButtonLabel: "Edit prices",
    pricesDialogTitle: "Prices (€)",
    resetPricesButton: "Defaults",
    saveButton: "Save",
    pricesSavedMessage: "Prices updated.",
    closeLabel: "Close",
    drinkListLabel: "Drink list",
    totalSectionLabel: "Total drinks",
    syncServerLabel: "Synced with server — refresh",
    syncLocalLabel: "Local storage — sync now",
    syncSuccessMessage: "Counters synced.",
    syncOfflineMessage: "Server unreachable, using local storage.",
    switchToDarkLabel: "Switch to dark theme",
    switchToLightLabel: "Switch to light theme",
    themeDarkName: "Espresso Noir",
    themeLightName: "Bistrot Parisien",
    resetDoneMessage: "All counters have been reset to zero.",
    addDrinkPrefix: "Add",
    removeDrinkPrefix: "Remove",
    totalWord: "Total",
    themeWord: "Theme",
    drinks: {
      "cafe-simple": { label: "Single coffee", subtitle: "Short espresso" },
      "cappuccino": { label: "Cappuccino", subtitle: "Milk foam" },
      "double": { label: "Double", subtitle: "Double espresso" },
      "creme": { label: "Latte", subtitle: "Coffee with milk" },
      "allonge": { label: "Lungo", subtitle: "Long espresso" },
      "the": { label: "Tea", subtitle: "Hot infusion" },
      "chocolat-chaud": { label: "Hot chocolate", subtitle: "Cocoa and milk" }
    }
  },
  {
    id: "pt",
    code: "PT",
    nativeName: "Português",
    appTitle: "Mon Café",
    totalLabel: "Total servido",
    totalPayLabel: "A pagar",
    resetButton: "Zerar",
    resetDialogTitle: "Zerar contadores?",
    resetDialogBody: "Todos os contadores voltarão a 0.",
    cancelButton: "Cancelar",
    confirmButton: "Confirmar",
    languageDialogTitle: "Idioma",
    languageAutoLabel: "Automático (sistema)",
    languageButtonLabel: "Mudar idioma",
    pricesButtonLabel: "Editar preços",
    pricesDialogTitle: "Preços (€)",
    resetPricesButton: "Padrão",
    saveButton: "Salvar",
    pricesSavedMessage: "Preços atualizados.",
    closeLabel: "Fechar",
    drinkListLabel: "Lista de bebidas",
    totalSectionLabel: "Total de bebidas",
    syncServerLabel: "Sincronizado com o servidor — atualizar",
    syncLocalLabel: "Memória local — sincronizar",
    syncSuccessMessage: "Contadores sincronizados.",
    syncOfflineMessage: "Servidor indisponível, usando memória local.",
    switchToDarkLabel: "Ativar tema escuro",
    switchToLightLabel: "Ativar tema claro",
    themeDarkName: "Espresso Noir",
    themeLightName: "Bistrot Parisien",
    resetDoneMessage: "Todos os contadores foram zerados.",
    addDrinkPrefix: "Adicionar",
    removeDrinkPrefix: "Remover",
    totalWord: "Total",
    themeWord: "Tema",
    drinks: {
      "cafe-simple": { label: "Café simples", subtitle: "Expresso curto" },
      "cappuccino": { label: "Cappuccino", subtitle: "Espuma de leite" },
      "double": { label: "Duplo", subtitle: "Expresso duplo" },
      "creme": { label: "Café com leite", subtitle: "Café cremoso" },
      "allonge": { label: "Café longo", subtitle: "Expresso longo" },
      "the": { label: "Chá", subtitle: "Infusão quente" },
      "chocolat-chaud": { label: "Chocolate quente", subtitle: "Cacau e leite" }
    }
  },
  {
    id: "de",
    code: "DE",
    nativeName: "Deutsch",
    appTitle: "Mon Café",
    totalLabel: "Gesamt",
    totalPayLabel: "Zu zahlen",
    resetButton: "Null",
    resetDialogTitle: "Zurücksetzen?",
    resetDialogBody: "Alle Zähler werden auf 0 gesetzt.",
    cancelButton: "Abbrechen",
    confirmButton: "Bestätigen",
    languageDialogTitle: "Sprache",
    languageAutoLabel: "Automatisch (System)",
    languageButtonLabel: "Sprache ändern",
    pricesButtonLabel: "Preise bearbeiten",
    pricesDialogTitle: "Preise (€)",
    resetPricesButton: "Standard",
    saveButton: "Speichern",
    pricesSavedMessage: "Preise aktualisiert.",
    closeLabel: "Schließen",
    drinkListLabel: "Getränkeliste",
    totalSectionLabel: "Gesamtzahl",
    syncServerLabel: "Mit Server synchronisiert — aktualisieren",
    syncLocalLabel: "Lokaler Speicher — synchronisieren",
    syncSuccessMessage: "Zähler synchronisiert.",
    syncOfflineMessage: "Server nicht erreichbar, lokaler Speicher aktiv.",
    switchToDarkLabel: "Zum dunklen Design wechseln",
    switchToLightLabel: "Zum hellen Design wechseln",
    themeDarkName: "Espresso Noir",
    themeLightName: "Bistrot Parisien",
    resetDoneMessage: "Alle Zähler wurden auf 0 zurückgesetzt.",
    addDrinkPrefix: "Hinzufügen",
    removeDrinkPrefix: "Entfernen",
    totalWord: "Gesamt",
    themeWord: "Design",
    drinks: {
      "cafe-simple": { label: "Espresso", subtitle: "Einfacher Kaffee" },
      "cappuccino": { label: "Cappuccino", subtitle: "Milchschaum" },
      "double": { label: "Doppelter", subtitle: "Doppelter Espresso" },
      "creme": { label: "Milchkaffee", subtitle: "Kaffee mit Milch" },
      "allonge": { label: "Verlängerter", subtitle: "Langer Espresso" },
      "the": { label: "Tee", subtitle: "Heißer Aufguss" },
      "chocolat-chaud": { label: "Heiße Schokolade", subtitle: "Kakao und Milch" }
    }
  },
  {
    id: "es",
    code: "ES",
    nativeName: "Español",
    appTitle: "Mon Café",
    totalLabel: "Total servido",
    totalPayLabel: "A pagar",
    resetButton: "Cero",
    resetDialogTitle: "¿Reiniciar a cero?",
    resetDialogBody: "Todos los contadores volverán a 0.",
    cancelButton: "Cancelar",
    confirmButton: "Confirmar",
    languageDialogTitle: "Idioma",
    languageAutoLabel: "Automático (sistema)",
    languageButtonLabel: "Cambiar idioma",
    pricesButtonLabel: "Editar precios",
    pricesDialogTitle: "Precios (€)",
    resetPricesButton: "Por defecto",
    saveButton: "Guardar",
    pricesSavedMessage: "Precios actualizados.",
    closeLabel: "Cerrar",
    drinkListLabel: "Lista de bebidas",
    totalSectionLabel: "Total de bebidas",
    syncServerLabel: "Sincronizado con el servidor — actualizar",
    syncLocalLabel: "Memoria local — sincronizar",
    syncSuccessMessage: "Contadores sincronizados.",
    syncOfflineMessage: "Servidor inaccesible, usando memoria local.",
    switchToDarkLabel: "Cambiar a tema oscuro",
    switchToLightLabel: "Cambiar a tema claro",
    themeDarkName: "Espresso Noir",
    themeLightName: "Bistrot Parisien",
    resetDoneMessage: "Todos los contadores se reiniciaron a cero.",
    addDrinkPrefix: "Añadir",
    removeDrinkPrefix: "Quitar",
    totalWord: "Total",
    themeWord: "Tema",
    drinks: {
      "cafe-simple": { label: "Café solo", subtitle: "Expreso corto" },
      "cappuccino": { label: "Capuchino", subtitle: "Espuma de leche" },
      "double": { label: "Doble", subtitle: "Expreso doble" },
      "creme": { label: "Café con leche", subtitle: "Con crema" },
      "allonge": { label: "Café largo", subtitle: "Expreso largo" },
      "the": { label: "Té", subtitle: "Infusión caliente" },
      "chocolat-chaud": { label: "Chocolate caliente", subtitle: "Cacao y leche" }
    }
  }
] as const;
