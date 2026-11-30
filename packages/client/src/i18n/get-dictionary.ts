import { normalizeLocale } from './locale'
import type { Locale } from './config'

// Define the dictionary structure
export interface Dictionary {
  // Navigation
  nav: {
    home: string
    dashboard: string
    wishlists: string
    signIn: string
    signUp: string
    signOut: string
    profile: string
  }

  // Authentication
  auth: {
    signIn: string
    signUp: string
    signOut: string
    signInToAccount: string
    createNewAccount: string
    or: string
    orContinueWith: string
    google: string
    facebook: string
    email: string
    emailAddress: string
    password: string
    confirmPassword: string
    signingIn: string
    signingUp: string
    backToHome: string
    invalidCredentials: string
    somethingWentWrong: string
    accountCreated: string
    welcome: string
    fullName: string
    passwordMismatch: string
    passwordTooShort: string
  }

  // Home page
  home: {
    hero: {
      title: string
      subtitle: string
      description: string
      getStarted: string
    }
    steps: {
      title: string
      create: string
      share: string
      claim: string
    }
    features: {
      title: string
      subtitle: string
      description: string
      easyCreation: {
        title: string
        description: string
      }
      simpleSharing: {
        title: string
        description: string
      }
      privacyProtected: {
        title: string
        description: string
      }
      noSurprises: {
        title: string
        description: string
      }
    }
    footer: {
      madeWith: string
      copyright: string
    }
  }

  // Dashboard
  dashboard: {
    welcome: string
    listHint: string
    stats: {
      activeLists: string
      totalItems: string
      fulfilled: string
      totalLists: string
    }
    sections: {
      activeWishlists: string
      fulfilledWishlists: string
      canceledWishlists: string
    }
    actions: {
      createWishlist: string
      createFirstWishlist: string
    }
    empty: {
      title: string
      description: string
    }
  }

  // Wishlist
  wishlist: {
    name: string
    description: string
    items: string
    item: string
    expiresAt: string
    createdAt: string
    updatedAt: string
    status: string
    accessLevel: string
    shareUrl: string
    claimed: string
    unclaimed: string
    claimedBy: string
    claimedAt: string
    totalItems: string
    claimedItems: string
    availableItems: string
    progress: string
    link: string
    notes: string
    addItem: string
    editItem: string
    deleteItem: string
    claimItem: string
    unclaimItem: string
    viewDetails: string
    editWishlist: string
    deleteWishlist: string
    shareWishlist: string
    duplicateWishlist: string
    closeWishlist: string
    reopenWishlist: string
    wishlistClosed: string
    wishlistExpired: string
    noItems: string
    addFirstItem: string
    itemDetails: string
    priority: {
      mustHave: string
      niceToHave: string
      ifYouInsist: string
    }
    itemTypes: {
      book: string
      trip: string
      clothing: string
      electronics: string
      experience: string
      other: string
    }
    wizard: {
      steps: {
        createList: string
        addItems: string
        share: string
      }
      moreOptions: string
      addAnother: string
      goToList: string
      continue: string
      back: string
      itemType: string
      itemsAdded: string
    }
    accessLevels: {
      public: string
      protected: string
      private: string
    }
    statuses: {
      active: string
      fulfilled: string
      canceled: string
      expired: string
    }
    form: {
      basicInformation: {
        title: string
        description: string
      }
      wishlistName: string
      wishlistNamePlaceholder: string
      description: string
      descriptionPlaceholder: string
      occasion: string
      occasionPlaceholder: string
      occasions: {
        birthday: string
        wedding: string
        baby: string
        christmas: string
        other: string
      }
      expirationDate: string
      expirationDateHelper: string
      privacyAccess: {
        title: string
        description: string
        whoCanAccess: string
        public: {
          title: string
          description: string
        }
        protected: {
          title: string
          description: string
        }
        private: {
          title: string
          description: string
        }
      }
      password: string
      passwordRequired: string
      wishlistItems: {
        title: string
        description: string
      }
      itemTitle: string
      itemTitlePlaceholder: string
      itemDescription: string
      itemDescriptionPlaceholder: string
      itemPriority: string
      itemPriorityHelper: string
      itemLink: string
      itemLinkPlaceholder: string
      addItem: string
      removeItem: string
      createWishlist: string
      creating: string
      saving: string
      passwordKeepCurrent: string
      validation: {
        nameRequired: string
        nameMaxLength: string
        descriptionMaxLength: string
        passwordRequired: string
        itemsRequired: string
        itemTitleRequired: string
        itemTitleMaxLength: string
        itemDescriptionMaxLength: string
        invalidUrl: string
        tooManyItems: string
      }
    }
    messages: {
      itemClaimed: string
      itemUnclaimed: string
      wishlistCreated: string
      wishlistUpdated: string
      wishlistDeleted: string
      linkCopied: string
      confirmDelete: string
      confirmDeleteItem: string
      confirmClose: string
      passwordRequired: string
      invalidPassword: string
      loginRequired: string
      notFound: string
      cannotDeleteClaimed: string
    }
    share: {
      title: string
      description: string
      email: string
      facebook: string
      twitter: string
      whatsapp: string
      qrCode: string
      qrHint: string
      emailSubject: string
      emailBody: string
      message: string
    }
  }

  // Common
  common: {
    loading: string
    save: string
    cancel: string
    delete: string
    edit: string
    create: string
    update: string
    share: string
    copy: string
    copied: string
    yes: string
    no: string
    confirm: string
    close: string
    back: string
    next: string
    previous: string
    optional: string
    required: string
  }
}

// Dictionary cache
const dictionaries: Record<Locale, Dictionary> = {} as Record<Locale, Dictionary>

export const getDictionary = async (inputLocale: string): Promise<Dictionary> => {
  const locale = normalizeLocale(inputLocale)

  if (!dictionaries[locale]) {
    const dictionaryModule = await import(`./dictionaries/${locale}.json`)
    dictionaries[locale] = dictionaryModule.default
  }

  return dictionaries[locale]
}
