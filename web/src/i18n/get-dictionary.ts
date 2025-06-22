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
  }

  // Home page
  home: {
    hero: {
      title: string
      subtitle: string
      getStarted: string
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
    status: string
    accessLevel: string
    shareUrl: string
    priority: {
      mustHave: string
      niceToHave: string
      ifYouInsist: string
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

export const getDictionary = async (locale: Locale): Promise<Dictionary> => {
  if (!dictionaries[locale]) {
    const dictionaryModule = await import(`./dictionaries/${locale}.json`)
    dictionaries[locale] = dictionaryModule.default
  }
  return dictionaries[locale]
}
