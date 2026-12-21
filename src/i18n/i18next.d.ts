import 'i18next';
import type common from './locales/vi/common.json';
import type nav from './locales/vi/nav.json';
import type home from './locales/vi/home.json';
import type search from './locales/vi/search.json';
import type kanji from './locales/vi/kanji.json';
import type srs from './locales/vi/srs.json';
import type vocab from './locales/vi/vocab.json';
import type settings from './locales/vi/settings.json';
import type seo from './locales/vi/seo.json';
import type auth from './locales/vi/auth.json';
import type jlpt from './locales/vi/jlpt.json';
import type tools from './locales/vi/tools.json';
import type social from './locales/vi/social.json';
import type guide from './locales/vi/guide.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof common;
      nav: typeof nav;
      home: typeof home;
      search: typeof search;
      kanji: typeof kanji;
      srs: typeof srs;
      vocab: typeof vocab;
      settings: typeof settings;
      seo: typeof seo;
      auth: typeof auth;
      jlpt: typeof jlpt;
      tools: typeof tools;
      social: typeof social;
      guide: typeof guide;
    };
  }
}
