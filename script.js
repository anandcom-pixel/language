/* ==========================================================================
   MaFolio — Literary, Language & Culture Hub
   5-Language i18n (Malayalam default) + 4-Theme Pill Switcher + Admin CMS Mode
   ========================================================================== */

(() => {
  'use strict';

  // Set this to your live Cloudflare Worker URL (no trailing slash)
  const API_BASE = "https://language.anand-com.workers.dev";
  // Set USE_MOCK_MODE to false once /api/mafolio-app is wired to your Groq API secret
  const USE_MOCK_MODE = true;

  function getApiBase() {
    return (API_BASE || '').trim().replace(/\/+$/, '');
  }

  function isPlaceholderApiBase() {
    const base = getApiBase();
    return !base || base.includes('YOUR-WORKER-URL');
  }

  const STORAGE_KEYS = {
    lang: 'folio_lang',
    theme: 'folio_color_theme',
    siteData: 'folio_site_data',
    legacyPoems: 'folio_user_poems',
    savedBooks: 'folio_saved_books',
    roleSession: 'folio_editor_role',
    authToken: 'folio_auth_token'
  };

  const ROLE_CREDENTIALS = {
    admin: 'Admin@1972',
    user1: 'user1234',
    sreegovind: 'johnyhotboy',
    gayathri: 'pyruvate1234'
  };
  const VALID_ROLES = Object.keys(ROLE_CREDENTIALS);
  const VALID_THEMES = ['orange-yellow', 'green-red-white', 'cream-black', 'blue-mint'];
  const VALID_LANGS = ['ml', 'hi', 'de', 'en', 'fr'];
  const DEFAULT_LANG = 'ml';
  const DEFAULT_THEME = 'orange-yellow';

  /* --------------------------------------------------------------------------
     Default 5-Language Content Store (Used for initial load & Reset to Default)
     -------------------------------------------------------------------------- */
  const DEFAULT_TRANSLATIONS = {
    ml: {
      ui: {
        'a11y.skip': 'ഉള്ളടക്കത്തിലേക്ക് കടക്കുക',
        'a11y.langLabel': 'ഭാഷ തിരഞ്ഞെടുക്കുക',
        'brand.name': 'MaFolio',
        'brand.sub': 'ഭാഷയും സാഹിത്യവും',
        'nav.histories': 'ചരിത്രം',
        'nav.learn': 'പഠനം',
        'nav.poems': 'കവിതകൾ',
        'nav.books': 'പുസ്തകങ്ങൾ',
        'nav.thoughts': 'ചിന്തകൾ',
        'nav.library': 'വായനശാല',
        'nav.photos': 'ചിത്രങ്ങൾ',
        'nav.apps': 'ആപ്പുകൾ',
        'theme.orange': 'ഓറഞ്ച്',
        'theme.green': 'പച്ച',
        'theme.cream': 'ക്രീം',
        'theme.mint': 'നീല',
        'hero.eyebrow': 'മലയാളം · ബഹുഭാഷാ വേദി',
        'hero.eyebrowSub': 'പഠനവും സാഹിത്യവും',
        'hero.title': 'ജീവിക്കുന്ന ഭാഷകളും പഴയ ലിപികളും ശാന്തമായ കവിതകളും സംഗമിക്കുന്നിടം.',
        'hero.tagline': 'ഭാഷാചരിത്രങ്ങൾ, ശാന്തമായ വായന, പദോല്പത്തി കൗതുകങ്ങൾ, ലോകമെമ്പാടുമുള്ള മൗലിക കവിതകൾ എന്നിവയ്ക്കായുള്ള ഒരു എഡിറ്റോറിയൽ സങ്കേതം.',
        'hero.ctaHistories': 'ചരിത്രം കാണുക',
        'hero.ctaPoem': 'കവിത സമർപ്പിക്കുക',
        'hero.ctaLearn': 'പദോല്പത്തി ശാല',
        'hero.ctaBooks': 'വായനാ മൂല',
        'hero.ctaQuiz': 'സാഹിത്യ ക്വിസ്',
        'hero.ctaApps': 'ഭാഷാ ആപ്പുകൾ',
        'hero.wordTag': 'പദ തിരഞ്ഞെടുപ്പ്',
        'hero.wordLang': 'ജാപ്പനീസ് · 日本語',
        'hero.wordSpotlight': 'Komorebi',
        'hero.wordPhonetic': '/ko.mo.ɾe.bi/ · 木漏れ日',
        'hero.wordMeaning': 'മരങ്ങളുടെ ഇലകൾക്കിടയിലൂടെ അരിച്ചിറങ്ങുന്ന ഇളം സൂര്യപ്രകാശം—നിഴലും ചൂടും ചേർന്ന ഈ ദൃശ്യത്തിന് ജാപ്പനീസിലുള്ള ഒറ്റ വാക്ക്.',
        'hero.quoteTag': 'അരികുകുറിപ്പ്',
        'hero.quoteCount': '42 തിരഞ്ഞെടുത്ത കൃതികൾ',
        'hero.quoteText': '“ഓരോ മനുഷ്യനും ഓരോ കല്ല് കൊണ്ടുവന്ന് പണിത മഹാനഗരമാണ് ഭാഷ.”',
        'hero.quoteAuthor': '— റാൽഫ് വാൽഡോ എമേഴ്സൺ',
        'histories.kicker': '01 · ഭാഷാ പാരമ്പര്യം',
        'histories.title': 'ലിപിയുടെയും വാക്കിന്റെയും ചരിത്രം',
        'histories.intro': 'കളിമൺ ഫലകങ്ങളും ഫിനീഷ്യൻ വ്യാപാരപ്പാതകളും അച്ചടിവിദ്യയും മനുഷ്യന്റെ ഓർമ്മയെ എങ്ങനെ രൂപപ്പെടുത്തിയെന്ന് അറിയുക.',
        'histories.shiftLabel': 'പ്രധാന മാറ്റം',
        'histories.legacyLabel': 'പൈതൃകം',
        'histories.prev': '← മുൻ കാലഘട്ടം',
        'histories.next': 'അടുത്ത കാലഘട്ടം →',
        'learn.kicker': '02 · ഭാഷാ പഠനശാല',
        'learn.title': 'പഠനകേന്ദ്രവും പദോല്പത്തിയും',
        'filter.all': 'എല്ലാം',
        'learn.filterEtymology': 'പദോല്പത്തി',
        'learn.filterUntranslatable': 'അനന്യ പദങ്ങൾ',
        'learn.filterScript': 'ലിപികൾ',
        'learn.reveal': 'കൂടുതൽ വായിക്കുക ↓',
        'learn.hide': 'മറയ്ക്കുക ↑',
        'books.kicker': '03 · തിരഞ്ഞെടുത്ത പുസ്തകങ്ങൾ',
        'books.title': 'പുസ്തകങ്ങളും വായനാമുറിയും',
        'books.catHistory': 'ചരിത്രം',
        'books.catPoetry': 'കവിത',
        'books.catFiction': 'നോവൽ',
        'books.catLinguistics': 'ഭാഷാശാസ്ത്രം',
        'books.save': '+ പട്ടികയിൽ ചേർക്കുക',
        'books.saved': '✓ വായനാപ്പട്ടികയിൽ ഉണ്ട്',
        'poems.kicker': '04 · തുറന്ന കാവ്യവേദി',
        'poems.title': 'കവിതകളും വായനക്കാരുടെ രചനകളും',
        'poems.intro': 'ഞങ്ങളുടെ ശേഖരത്തിലെ കവിതകൾ വായിക്കുക, അല്ലെങ്കിൽ നിങ്ങളുടെ സ്വന്തം കവിത ഇവിടെ ചേർക്കുക. രചനകൾ ബ്രൗസറിൽ സൂക്ഷിക്കപ്പെടും.',
        'poems.formTitle': 'കവിത സമർപ്പിക്കുക',
        'poems.formSub': 'ഏത് ഭാഷയിലുമുള്ള നിങ്ങളുടെ വരികൾ പങ്കുവയ്ക്കൂ.',
        'poems.labelTitle': 'കവിതയുടെ പേര്',
        'poems.phTitle': 'ഉദാ: മുറ്റത്തെ മഴ',
        'poems.labelAuthor': 'രചയിതാവ്',
        'poems.phAuthor': 'നിങ്ങളുടെ പേര്',
        'poems.labelLanguage': 'ഭാഷ',
        'poems.phLanguage': 'ഉദാ: മലയാളം, English',
        'poems.labelBody': 'കവിത',
        'poems.phBody': 'നിങ്ങളുടെ വരികൾ ഇവിടെ എഴുതുക...',
        'poems.submitBtn': 'കാവ്യവേദിയിൽ പ്രസിദ്ധീകരിക്കുക',
        'poems.wallHint': 'സെരിഫ് പതിപ്പ് · ലോക്കൽ ശേഖരം',
        'poems.readerBadge': 'വായനക്കാരന്റെ രചന',
        'poems.featuredBadge': '★ തിരഞ്ഞെടുത്തത്',
        'poems.hiddenBadge': 'മറച്ചുവച്ചത്',
        'poems.removeBtn': 'നീക്കം ചെയ്യുക',
        'poems.countWord': 'കവിതകൾ',
        'poems.errTitle': 'കവിതയ്ക്ക് ഒരു പേര് നൽകുക (കുറഞ്ഞത് 2 അക്ഷരങ്ങൾ).',
        'poems.errAuthor': 'രചയിതാവിന്റെ പേര് നൽകുക.',
        'poems.errLanguage': 'കവിതയുടെ ഭാഷ രേഖപ്പെടുത്തുക.',
        'poems.errBody': 'കുറഞ്ഞത് 10 അക്ഷരങ്ങളെങ്കിലും കവിതയായി എഴുതുക.',
        'poems.successMsg': 'നിങ്ങളുടെ കവിത കാവ്യവേദിയിൽ ചേർത്തിരിക്കുന്നു!',
        'thoughts.kicker': '05 · ലേഖനങ്ങളും ചിന്തകളും',
        'thoughts.title': 'ചിന്തകളും കുറിപ്പുകളും',
        'thoughts.intro': 'വിവർത്തനം, ശാന്തമായ വായന, ചിഹ്നങ്ങളുടെ സംഗീതം എന്നിവയെക്കുറിച്ചുള്ള ചെറിയ കുറിപ്പുകൾ.',
        'thoughts.readMore': 'മുഴുവൻ വായിക്കുക ↓',
        'thoughts.readLess': 'ചുരുക്കുക ↑',
        'library.kicker': '06 · വായനശാല വിനോദം',
        'library.title': 'വായനശാലയും വിജ്ഞാനക്കളിയും',
        'library.intro': 'പദോല്പത്തിയിലും ലോകസാഹിത്യത്തിലുമുള്ള അറിവ് പരീക്ഷിക്കുക, അല്ലെങ്കിൽ ഇന്നത്തെ വായനയ്ക്കായി ഒരു ഉദ്ധരണിയും പുസ്തകവും തിരഞ്ഞെടുക്കുക.',
        'library.quizTag': 'സാഹിത്യ & ഭാഷാ ക്വിസ്',
        'library.quizReset': 'വീണ്ടും തുടങ്ങുക',
        'library.quizNext': 'അടുത്ത ചോദ്യം →',
        'library.quizFinish': 'ക്വിസ് പൂർത്തിയാക്കുക',
        'library.scorePrefix': 'സ്കോർ:',
        'library.questionWord': 'ചോദ്യം',
        'library.quizDoneTitle': 'ക്വിസ് പൂർത്തിയായി',
        'library.quizDoneScore': 'നിങ്ങളുടെ സ്കോർ: {score} / {total}',
        'library.quizHigh': 'മികച്ച ഭാഷാപ്രേമി! ലിപികളിലും കഥകളിലും നിങ്ങൾക്ക് നല്ല അറിവുണ്ട്.',
        'library.quizLow': 'ജിജ്ഞാസയാണ് അറിവിന്റെ തുടക്കം. വീണ്ടും കളിക്കാൻ റീസെറ്റ് ചെയ്യുക.',
        'library.correctPrefix': 'ശരിയാണ് —',
        'library.wrongPrefix': 'ശരിയല്ല —',
        'library.genTag': 'യാദൃച്ഛിക മേശ',
        'library.genMeta': 'തിരഞ്ഞെടുത്ത ശേഖരം',
        'library.genTitle': 'പുസ്തകവും ഉദ്ധരണിയും',
        'library.genSub': 'ഇന്ന് രാത്രി എന്ത് വായിക്കണമെന്ന് സംശയമാണോ? വായനശാലയിൽ നിന്ന് ഒരു ജോഡി തിരഞ്ഞെടുക്കൂ.',
        'library.pairedLabel': 'ജോഡി പുസ്തകം:',
        'library.genBtn': '✦ പുതിയൊരെണ്ണം തിരഞ്ഞെടുക്കുക',
        'photos.kicker': '07 · ദൃശ്യശേഖരം',
        'photos.title': 'സാംസ്കാരിക & സാഹിത്യ ഗാലറി',
        'photos.intro': 'വായനാമുറികൾ, അച്ചടിയച്ചുകൾ, മഷിക്കൂടുകൾ, ശാന്തമായ ലൈബ്രറികൾ എന്നിവയുടെ ദൃശ്യപഠനങ്ങൾ. വലുതാക്കി കാണാൻ ക്ലിക്ക് ചെയ്യുക.',
        'photos.prev': '← മുൻപത്തേത്',
        'photos.next': 'അടുത്തത് →',
        'footer.name': 'MaFolio — സാഹിത്യം, ഭാഷ, സംസ്കാരം',
        'footer.note': 'മലയാളം, ഹിന്ദി, ജർമ്മൻ, ഇംഗ്ലീഷ്, ഫ്രഞ്ച് ഭാഷകളിൽ ലഭ്യം.',
        'footer.top': 'മുകളിലേക്ക് ↑',
        'apps.kicker': '08 · നിത്യോപയോഗ സഹായികൾ',
        'apps.title': 'മിനി ഭാഷാ ആപ്പുകൾ',
        'apps.intro': 'എളുപ്പത്തിൽ ഉപയോഗിക്കാവുന്ന മൂന്ന് ചെറിയ എഴുത്ത് സഹായികൾ—സങ്കീർണ്ണമായ വാചകങ്ങൾ ലളിതമാക്കാനും കവിതകൾ മിനുക്കാനും വാക്കുകളുടെ വേരുകൾ കണ്ടെത്താനും ഇവിടെ ശ്രമിക്കാം.',
        'apps.jargon.badge': 'ലളിതമായ ഭാഷ',
        'apps.jargon.tag': 'മാറ്റിയെഴുത്ത് + 3 കുറിപ്പുകൾ',
        'apps.jargon.title': 'ജാർഗൺ പരിഭാഷകൻ',
        'apps.jargon.desc': 'കടുപ്പമുള്ളതോ ഔദ്യോഗികമോ ആയ വാചകങ്ങളെ ലളിതവും സൗഹൃദപരവുമായ ഭാഷയിലേക്കും 3 ചെറു കുറിപ്പുകളിലേക്കും മാറ്റുന്നു.',
        'apps.jargon.open': 'തുറക്കുക',
        'apps.jargon.modalDesc': 'കടുപ്പമുള്ള വാചകങ്ങൾ ഇവിടെ ചേർത്താൽ ലളിതമായ വിവരണവും 3 ചെറു കുറിപ്പുകളും ലഭിക്കും.',
        'apps.jargon.label': 'ലളിതമാക്കേണ്ട വാചകം',
        'apps.jargon.placeholder': 'ഒരു ഔദ്യോഗിക ഇമെയിലോ അറിയിപ്പോ സങ്കീർണ്ണ വാചകമോ ഇവിടെ ചേർക്കൂ...',
        'apps.jargon.action': 'ലളിതമാക്കുക',
        'apps.jargon.sample1Label': 'കോർപ്പറേറ്റ് ഇമെയിൽ വാചകം',
        'apps.jargon.sample1Value': 'Pursuant to our earlier communication, please be advised that we are unable to expedite your reimbursement request prior to the conclusion of the quarterly fiscal audit.',
        'apps.jargon.sample2Label': 'ഔദ്യോഗിക നോട്ടീസ് വാചകം',
        'apps.jargon.sample2Value': 'Failure to remit the requisite documentation within the stipulated timeframe may result in the temporary suspension of portal privileges.',
        'apps.poem.badge': 'സൗമ്യ തിരുത്തൽ',
        'apps.poem.tag': 'കവിയുടെ ശൈലി കാക്കുന്നു',
        'apps.poem.title': 'കവിതാ പരിശോധകൻ',
        'apps.poem.desc': 'നിങ്ങളുടെ തനതായ ശൈലി നഷ്ടപ്പെടുത്താതെ കവിതയിലെ അക്ഷരത്തെറ്റുകളും വ്യാകരണവും താളവും പരിശോധിക്കുന്നു.',
        'apps.poem.open': 'പരിശോധിക്കുക',
        'apps.poem.modalDesc': 'നിങ്ങളുടെ ശൈലി നിലനിർത്തിക്കൊണ്ട് കവിതയിലെ അക്ഷരശുദ്ധിയും താളവും പരിശോധിക്കാം.',
        'apps.poem.label': 'നിങ്ങളുടെ കവിതാ വരികൾ',
        'apps.poem.placeholder': 'നിങ്ങളുടെ കവിതയോ വരികളോ ഇവിടെ ചേർക്കൂ...',
        'apps.poem.action': 'കവിത പരിശോധിക്കുക',
        'apps.poem.sample1Label': '4 വരി ഇംഗ്ലീഷ് കവിത',
        'apps.poem.sample1Value': 'Morning light spills across the quiet windowsill,\nwhere two sparrows argue about crumbs.\ni forgot to recieve the note last night,\nand the wind turned three pages for me.',
        'apps.poem.sample2Label': 'ചെറിയ ഈരടി',
        'apps.poem.sample2Value': 'മഴ തോർന്ന വേപ്പുമരച്ചുവട്ടിൽ,\nനനഞ്ഞ മുറ്റം ആകാശത്തിന്റെ ചെറിയൊരു കഷ്ണം കാക്കുന്നു.',
        'apps.roots.badge': '5 ഭാഷകൾ',
        'apps.roots.tag': 'ഉത്ഭവവും ഓർമ്മക്കുറിപ്പും',
        'apps.roots.title': 'ദ്രുത പദവേരുകൾ',
        'apps.roots.desc': 'മലയാളം, ഇംഗ്ലീഷ്, ഫ്രഞ്ച്, ജർമ്മൻ, സ്പാനിഷ് ഭാഷകളിലെ വാക്കുകളുടെ ഉത്ഭവവും ലളിതമായ ഓർമ്മക്കുറിപ്പും അറിയാം.',
        'apps.roots.open': 'വേരുകൾ കാണുക',
        'apps.roots.modalDesc': 'മലയാളം, ഇംഗ്ലീഷ്, ഫ്രഞ്ച്, ജർമ്മൻ, സ്പാനിഷ് ഭാഷകളിൽ ഏതെങ്കിലും ഒരു വാക്ക് നൽകൂ.',
        'apps.roots.label': 'ഒരു വാക്ക് നൽകുക',
        'apps.roots.placeholder': 'ഉദാഹരണം: Coir (കയർ), Saudade, Papillon, Fernweh, Sobremesa...',
        'apps.roots.action': 'വാക്ക് തിരയുക',
        'apps.roots.sample1Label': 'Coir (കയർ)',
        'apps.roots.sample1Value': 'Coir (കയർ)',
        'apps.roots.sample2Label': 'Saudade',
        'apps.roots.sample2Value': 'Saudade',
        'apps.modal.trySample': 'മാതൃക പരീക്ഷിക്കൂ:',
        'apps.modal.copy': 'പകർത്തുക',
        'apps.modal.copied': 'പകർത്തി!',
        'apps.modal.reset': 'വീണ്ടും തുടങ്ങുക',
        'apps.modal.closeLabel': 'മിനി ആപ്പ് അടയ്ക്കുക',
        'apps.modal.working': 'പരിശോധിക്കുന്നു...',
        'apps.modal.mockBadge': 'മോക്ക് മോഡ്',
        'apps.modal.liveBadge': 'ലൈവ് സഹായി',
        'apps.modal.errEmpty': 'ദയവായി ഒരു വാചകം ടൈപ്പ് ചെയ്യുകയോ മുകളിലെ മാതൃക തിരഞ്ഞെടുക്കുകയോ ചെയ്യൂ.',
        'apps.modal.errSpam': 'അഭ്യർത്ഥന തടഞ്ഞിരിക്കുന്നു.',
        'apps.modal.errFailed': 'സഹായിയെ ഇപ്പോൾ ലഭ്യമാകുന്നില്ല. അല്പസമയത്തിന് ശേഷം വീണ്ടും ശ്രമിക്കൂ.'
      },
      timeline: [
        { era: 'ബി.സി.ഇ. 3200', shortLabel: 'ക്യൂണിഫോം', glyph: '𒀀', region: 'മെസൊപ്പൊട്ടേമിയ', script: 'സുമേറിയൻ ക്യൂണിഫോം', heading: 'നനഞ്ഞ കളിമണ്ണിലെ ആപ്പുമുന എഴുത്തുകൾ', summary: 'ഉറൂക്കിലെ ധാന്യശാലകളിൽ തുടങ്ങിയ ഈ എഴുത്തുരീതി പതുക്കെ ഗിൽഗമേഷ് ഇതിഹാസം പോലുള്ള കാവ്യങ്ങൾ രേഖപ്പെടുത്താൻ കഴിവുള്ള ലിപിയായി വളർന്നു.', shift: 'ചിത്രലിപിയിൽ നിന്ന് ശബ്ദലിപിയിലേക്ക്', legacy: 'അക്കാഡിയൻ, ഹിറ്റൈറ്റ്, പഴയ പേർഷ്യൻ ഭാഷകൾ സ്വീകരിച്ചു' },
        { era: 'ബി.സി.ഇ. 1050', shortLabel: 'ഫിനീഷ്യൻ', glyph: '𐤀', region: 'മെഡിറ്ററേനിയൻ', script: 'ഫിനീഷ്യൻ അക്ഷരമാല', heading: 'കടൽ കടന്ന ഇരുപത്തിരണ്ട് അക്ഷരങ്ങൾ', summary: 'കടൽവ്യാപാരികൾ നൂറുകണക്കിന് സങ്കീർണ്ണ ചിഹ്നങ്ങളെ ലളിതമായ 22 വ്യഞ്ജനാക്ഷരങ്ങളാക്കി മാറ്റി. കപ്പലിൽ വെച്ചുപോലും എളുപ്പത്തിൽ പഠിക്കാവുന്ന ലിപിയായിരുന്നു ഇത്.', shift: 'ലളിതമായ വ്യഞ്ജന അക്ഷരമാല', legacy: 'ഗ്രീക്ക്, ലാറ്റിൻ, അറബിക്, ഹീബ്രു ലിപികളുടെ മുൻഗാമി' },
        { era: 'സി.ഇ. 800', shortLabel: 'ബഗ്ദാദ്', glyph: 'قلم', region: 'ബഗ്ദാദ്', script: 'ക്ലാസിക്കൽ അറബിക് കാലിഗ്രഫി', heading: 'മഹത്തായ വിവർത്തന പ്രസ്ഥാനം', summary: 'ബൈത്തുൽ ഹിക്മയിലെ പണ്ഡിതന്മാർ ഗ്രീക്ക് തത്വശാസ്ത്രവും സംസ്കൃത ജ്യോതിശാസ്ത്രവും അറബിയിലേക്ക് വിവർത്തനം ചെയ്തു; കാലിഗ്രഫി ചിന്തയുടെ കലയായി മാറി.', shift: 'ബഹുഭാഷാ സംയോജനവും കാലിഗ്രഫിയും', legacy: 'ശാസ്ത്രവും കവിതയും ലോകത്തിന് സംരക്ഷിച്ചു നൽകി' },
        { era: 'സി.ഇ. 1443', shortLabel: 'ഹംഗുൾ', glyph: '한', region: 'കൊറിയ', script: 'ഹംഗുൾ ലിപി', heading: 'വായയുടെ ആകൃതിയിലുള്ള അക്ഷരങ്ങൾ', summary: 'സാധാരണ ജനങ്ങൾക്ക് എളുപ്പത്തിൽ എഴുതാനും വായിക്കാനും സെജോംഗ് രാജാവ് രൂപകല്പന ചെയ്ത ഹംഗുൾ അക്ഷരങ്ങൾ നാവും ചുണ്ടും പ്രവർത്തിക്കുന്ന ആകൃതിയെ അനുകരിക്കുന്നു.', shift: 'ശബ്ദശാസ്ത്രപരമായ ലിപി രൂപകല്പന', legacy: 'ലോകത്തിലെ ഏറ്റവും ശാസ്ത്രീയമായ ലിപികളിലൊന്ന്' },
        { era: 'സി.ഇ. 1450', shortLabel: 'അച്ചടി', glyph: '¶', region: 'മൈൻസ് & യൂറോപ്പ്', script: 'ലോഹ അച്ചടി വിദ്യ', heading: 'താളിയോലകളിൽ നിന്ന് അച്ചടി പുസ്തകങ്ങളിലേക്ക്', summary: 'ചലിക്കുന്ന ലോഹ അച്ചുകളുടെ വരവ് പ്രാദേശിക ഭാഷകളിലെ നോവലുകളും കവിതകളും പൊതുജനങ്ങളിലേക്ക് വേഗത്തിൽ എത്തിച്ചു.', shift: 'കൈയെഴുത്തിൽ നിന്ന് അച്ചടിയിലേക്ക്', legacy: 'ആധുനിക അക്ഷരവിന്യാസത്തിന് അടിത്തറയിട്ടു' },
        { era: '21-ാം നൂറ്റാണ്ട്', shortLabel: 'പുനരുജ്ജീവനം', glyph: 'അ', region: 'ആഗോളം', script: 'ഡിജിറ്റൽ ഭാഷാ സംരക്ഷണം', heading: 'ഡിജിറ്റൽ ലോകത്ത് ഉണരുന്ന പ്രാദേശിക ഭാഷകൾ', summary: 'യൂണിക്കോഡും തദ്ദേശീയ കീബോർഡുകളും വഴി പുരാതനവും പ്രാദേശികവുമായ നൂറിലേറെ ലിപികൾ ഇന്ന് ഡിജിറ്റൽ സ്ക്രീനുകളിൽ ജീവിക്കുന്നു.', shift: 'വാമൊഴിയിൽ നിന്ന് ഡിജിറ്റൽ ശേഖരത്തിലേക്ക്', legacy: '160-ലധികം ലിപികൾ ഇന്ന് യൂണിക്കോഡിൽ' }
      ],
      learnCards: [
        { category: 'etymology', label: 'പദോല്പത്തി', lang: 'ലാറ്റിൻ → ഇംഗ്ലീഷ്', term: 'Salary (ശമ്പളം)', origin: 'ലാറ്റിൻ salarium (“ഉപ്പ് പണം”)', teaser: 'മാസശമ്പളത്തെ സൂചിപ്പിക്കുന്ന പദത്തിന് ഉപ്പുമായി എന്ത് ബന്ധം?', detail: 'റോമൻ സൈനികർക്ക് ഭക്ഷണം കേടുകൂടാതെ സൂക്ഷിക്കാനുള്ള ഉപ്പ് വാങ്ങാൻ നൽകിയിരുന്ന അലവൻസായ salarium എന്ന പദത്തിൽ നിന്നാണ് Salary വന്നത്.', example: 'ബന്ധപ്പെട്ട വാക്കുകൾ: sal (സ്പാനിഷ്), sel (ഫ്രഞ്ച്), salad.' },
        { category: 'untranslatable', label: 'അനന്യ പദം', lang: 'പോർച്ചുഗീസ്', term: 'Saudade (സൗദാദെ)', origin: 'ലാറ്റിൻ solitas (“ഏകാന്തത”)', teaser: 'മധുരവും വേദനയും കലർന്ന ഒരു ഗൃഹാതുരത്വം.', detail: 'തിരിച്ചുവരാത്ത ഒരാളെയോ ഒരു കാലത്തെയോ കുറിച്ചുള്ള ആഴമേറിയ ഓർമ്മയും അതേസമയം അത് സംഭവിച്ചതിലുള്ള നന്ദിയും ചേർന്ന വികാരമാണ് Saudade.', example: '“Tenho saudades dos verões antigos.” — പഴയ വേനലുകളെ ഞാൻ ഓർക്കുന്നു.' },
        { category: 'script', label: 'ലിപികൾ', lang: 'ഗ്രീക്ക് → ടൈപ്പോഗ്രാഫി', term: 'Ampersand (&)', origin: 'ലാറ്റിൻ “et” (ഉം) എന്നതിന്റെ സംയുക്ത രൂപം', teaser: 'രണ്ട് ലാറ്റിൻ അക്ഷരങ്ങൾ എങ്ങനെ ഒരൊറ്റ ചിഹ്നമായി മാറി?', detail: 'റോമൻ എഴുത്തുകാർ e, t എന്നീ അക്ഷരങ്ങൾ ഒറ്റവരയിൽ ചേർത്തെഴുതിയതാണ് & ചിഹ്നമായി മാറിയത്.', example: 'ഇറ്റാലിക് ഫോണ്ടുകളിൽ E + T എന്നീ അക്ഷരങ്ങളുടെ രൂപം വ്യക്തമായി കാണാം.' },
        { category: 'etymology', label: 'പദോല്പത്തി', lang: 'അറബിക് → ഇംഗ്ലീഷ്', term: 'Cipher (രഹസ്യലിപി)', origin: 'അറബിക് ṣifr (صفر, “പൂജ്യം”)', teaser: '‘ഒന്നുമില്ലായ്മ’ എന്നർത്ഥമുള്ള വാക്ക് എങ്ങനെ രഹസ്യകോഡായി?', detail: 'പൂജ്യം എന്ന ആശയം മധ്യകാല യൂറോപ്പിൽ അത്ര കൗതുകകരമായിരുന്നതിനാൽ cifra എന്ന പദം പിന്നീട് രഹസ്യ എഴുത്തിനെ സൂചിപ്പിക്കാൻ ഉപയോഗിച്ചു.', example: 'ഇതേ പദത്തിൽ നിന്നാണ് “zero” എന്ന വാക്കും ഉണ്ടായത്.' },
        { category: 'untranslatable', label: 'അനന്യ പദം', lang: 'ഡാനിഷ് / നോർവീജിയൻ', term: 'Forelsket', origin: 'നോർത്ത് ജെർമ്മനിക്', teaser: 'പ്രണയത്തിന്റെ ആദ്യ നിമിഷങ്ങളിലെ വിവരിക്കാനാവാത്ത ആവേശം.', detail: 'ഒരാളോട് ഇഷ്ടം തോന്നിത്തുടങ്ങുന്ന ആദ്യ നാളുകളിലെ ഭാരമില്ലാത്ത സന്തോഷത്തെയാണ് ഈ വാക്ക് കുറിക്കുന്നത്.', example: 'സ്ഥിരമായ സ്നേഹത്തെ സൂചിപ്പിക്കുന്ന “elsker” എന്നതിൽ നിന്ന് വ്യത്യസ്തം.' },
        { category: 'script', label: 'ലിപികൾ', lang: 'ഗ്രീക്ക് ശിലാലിഖിതം', term: 'Boustrophedon', origin: '“കാള വയൽ ഉഴുന്നതുപോലെ”', teaser: 'ഒരു വരി ഇടത്തുനിന്ന് വലത്തോട്ടും അടുത്ത വരി തിരിച്ചും എഴുതുന്ന രീതി.', detail: 'വലിയ കൽച്ചുമരുകളിൽ എഴുതുമ്പോൾ വായനക്കാരന്റെ കണ്ണ് തുടക്കത്തിലേക്ക് മടങ്ങാതെ തുടർച്ചയായി വായിക്കാനായിരുന്നു ഈ രീതി.', example: 'ഓരോ വരിയിലും അക്ഷരങ്ങളുടെ ദിശയും തിരിയുന്നു.' }
      ],
      books: [
        { id: 'book-1', title: 'വാക്കുകളുടെ സാമ്രാജ്യങ്ങൾ', author: 'നിക്കോളാസ് ഓസ്‌റ്റ്‌ലർ', category: 'History', catLabel: 'ചരിത്രം', year: '2005', color: '#14532D', coverUrl: '', review: 'ചില ഭാഷകൾ ഭൂഖണ്ഡങ്ങൾ കീഴടക്കുമ്പോൾ മറ്റു ചിലത് എങ്ങനെ നിശ്ശബ്ദമായി മറയുന്നുവെന്ന് പറയുന്ന ഭാഷാചരിത്രം.' },
        { id: 'book-2', title: 'ആരാധനകൾ (Devotions)', author: 'മേരി ഒലിവർ', category: 'Poetry', catLabel: 'കവിത', year: '2017', color: '#C62828', coverUrl: '', review: 'നദികളെയും പക്ഷികളെയും ശാന്തമായ നിമിഷങ്ങളെയും കുറിച്ച് ലളിതവും മനോഹരവുമായ കവിതകൾ.' },
        { id: 'book-3', title: 'അദൃശ്യ നഗരങ്ങൾ', author: 'ഇറ്റാലോ കാൽവിനോ', category: 'Fiction', catLabel: 'നോവൽ', year: '1972', color: '#1E40AF', coverUrl: '', review: 'മാർക്കോ പോളോ കുബ്ലായ് ഖാനോട് വിവരിക്കുന്ന അമ്പത്തഞ്ച് സാങ്കല്പിക നഗരങ്ങളുടെ കാവ്യാത്മക കഥ.' },
        { id: 'book-4', title: 'ഭാഷയുടെ കണ്ണാടിയിലൂടെ', author: 'ഗൈ ഡ്യൂഷർ', category: 'Linguistics', catLabel: 'ഭാഷാശാസ്ത്രം', year: '2010', color: '#7C4A1E', coverUrl: '', review: 'നാം സംസാരിക്കുന്ന ഭാഷ നിറങ്ങളെയും ദിശകളെയും നാം കാണുന്ന രീതിയെ എങ്ങനെ സ്വാധീനിക്കുന്നു എന്ന അന്വേഷണം.' },
        { id: 'book-5', title: 'പക്ഷികളുടെ സമ്മേളനം', author: 'ഫരീദുദ്ദീൻ അത്താർ', category: 'Poetry', catLabel: 'കവിത', year: '1177', color: '#9A4816', coverUrl: '', review: 'തങ്ങളുടെ യഥാർത്ഥ രാജാവിനെ തേടി ഏഴ് താഴ്വരകൾ കടക്കുന്ന പക്ഷികളുടെ ക്ലാസിക് പേർഷ്യൻ കാവ്യം.' },
        { id: 'book-6', title: 'റോസാപ്പൂവിന്റെ പേര്', author: 'ഉംബർട്ടോ എക്കോ', category: 'Fiction', catLabel: 'നോവൽ', year: '1980', color: '#2B1D0E', coverUrl: '', review: 'മധ്യകാല ആശ്രമത്തിലെ വലിയൊരു ലൈബ്രറിയും നിഗൂഢമായ കയ്യെഴുത്തുപ്രതികളും കേന്ദ്രീകരിച്ചുള്ള നോവൽ.' }
      ],
      starterPoems: [
        { id: 'seed-1', title: 'മഴയുടെ നിഘണ്ടു', author: 'മീര നായർ', language: 'മലയാളം', body: 'ഓരോ മേൽക്കൂരയും മഴയെ വേറെ തരത്തിൽ വിവർത്തനം ചെയ്യുന്നു;\nഓടിൻപുറത്ത് താളം മുറുകുന്നു,\nഓലപ്പുരയിൽ അത് നിശ്ശബ്ദമായി അലിയുന്നു,\nകൽപ്പടവുകളിൽ തണുത്ത വിരാമചിഹ്നങ്ങൾ മാത്രം ബാക്കി.', approved: true, featured: true },
        { id: 'seed-2', title: 'സന്ധ്യയിലെ കടലാസ് റാന്തൽ', author: 'ഹരുക്കി സാതോ', language: 'ജാപ്പനീസ് വിവർത്തനം', body: 'രണ്ട് ദേവദാരു ഇടവഴികൾക്കിടയിൽ\nഒക്ടോബറിൽ മഷി പതുക്കെ ഉണങ്ങുന്നു;\nഒരൊറ്റ ബ്രഷ് വരയിൽ നദി ഒഴുകുന്നു\nകടത്തുകാരൻ വീട്ടിൽ പോയതിനു ശേഷവും.', approved: true, featured: false },
        { id: 'seed-3', title: 'ചായയും അരികുകുറിപ്പുകളും', author: 'നാദിയ ഖുറേഷി', language: 'ഉർദു / മലയാളം', body: 'ഏലക്കായ് ഗന്ധം നാൽപ്പത്തിരണ്ടാം പേജിലേക്ക് ഉയരുന്നു,\n1998-ൽ ആരോ അവിടെ പെൻസിൽ കൊണ്ട് വരയിട്ടിരുന്നു.\nഇരുപത്തിയെട്ട് ശീതകാലങ്ങൾക്കപ്പുറം\nരണ്ട് അപരിചിതർ ഒരേ വരി പങ്കിടുന്നു.', approved: true, featured: false },
        { id: 'seed-4', title: 'മറന്നുപോയ അക്ഷരം', author: 'മത്തെയോ അൽവारेസ്', language: 'Español', body: 'En la esquina de una vieja biblioteca\nduerme una letra que nadie pronuncia;\nguarda el peso exacto de una promesa\nhecha en voz baja.', approved: true, featured: false }
      ],
      thoughts: [
        {
          id: 'th-1',
          type: 'lead',
          tag: 'പ്രധാന ലേഖനം',
          readTime: '4 മിനിറ്റ് വായന',
          title: 'ചിഹ്നങ്ങളുടെ വിവർത്തനം ചെയ്യാനാവാത്ത സംഗീതം',
          excerpt: 'വാക്കുകളുടെ ഘടന മാറുന്നതിന് മുമ്പേ തന്നെ ഒരു സംസ്കാരം താളത്തിൽ ശ്വസിക്കുന്നതെങ്ങനെയെന്ന് വിരാമചിഹ്നങ്ങൾ വെളിപ്പെടുത്തുന്നു. ചോദ്യം തുടങ്ങുന്നതിന് മുമ്പേ സ്വരം ഉയർത്താൻ ഓർമ്മിപ്പിക്കുന്ന സ്പാനിഷ് തലതിരിഞ്ഞ ചോദ്യചിഹ്നവും സംസ്കൃതത്തിലെ ദണ്ഡവും ഇതിന് ഉദാഹരണമാണ്.',
          extra1: 'പുരാതന ഗ്രീക്ക് ലിഖിതങ്ങളിൽ വാക്കുകൾക്കിടയിൽ വിടവില്ലാതെ തുടർച്ചയായി എഴുതിയിരുന്നതിനാൽ വായന ഒരു കൂട്ടായ ശബ്ദപ്രക്രിയയായിരുന്നു. ഒരു ചിന്ത എവിടെ അവസാനിക്കുന്നുവെന്ന് അറിയാൻ അക്ഷരങ്ങൾ ഉച്ചത്തിൽ വായിക്കണമായിരുന്നു.',
          extra2: 'ഇന്ന് നാം ഉപയോഗിക്കുന്ന ഓരോ കോമയും ഡാഷും നിശ്ശബ്ദതയ്ക്കുള്ള ചെറിയ താളക്രമങ്ങളാണ്. ശ്രദ്ധയോടെ വായിക്കുക എന്നാൽ ആ വിരാമങ്ങളെ ബഹുമാനിക്കുക എന്നാണ്.',
          byline: 'എലീന വാൻസ് · ലക്കം 14'
        },
        {
          id: 'th-2',
          type: 'quote',
          tag: 'പഠനക്കുറിപ്പ്',
          readTime: '',
          title: '',
          excerpt: '“രണ്ടാമതൊരു ഭാഷ പഠിക്കുക എന്നാൽ വെറുമൊരു നിഘണ്ടു നേടലല്ല, രണ്ടാമതൊരു ആത്മാവിനെ അറിയലാണ്.”',
          extra1: 'വ്യാകരണം ഒരു സമൂഹത്തിന്റെ ചിന്താശൈലിയെക്കൂടി വഹിക്കുന്നു എന്ന ഓർമ്മപ്പെടുത്തൽ.',
          extra2: '',
          byline: ''
        },
        {
          id: 'th-3',
          type: 'note',
          tag: 'ആലോചന',
          readTime: '2 മിനിറ്റ് വായന',
          title: 'പെൻസിൽ കൊണ്ട് അടിവരയിടുന്നതിന്റെ സൗന്ദര്യം',
          excerpt: 'പുസ്തകത്തിന്റെ അരികിലെ ഒരു ചെറിയ പെൻസിൽ അടയാളം ഭാവിയിലെ നിങ്ങളിലേക്ക് എഴുതിയ ഒരു കത്താണ്—ആ വരിയിൽ നിങ്ങൾ ഒരിക്കൽ നിന്നുപോയി എന്നതിന്റെ തെളിവ്.',
          extra1: '',
          extra2: '',
          byline: 'താരിഖ് അൽ-മൻസൂർ'
        },
        {
          id: 'th-4',
          type: 'note',
          tag: 'വിവർത്തനം',
          readTime: '3 മിനിറ്റ് വായന',
          title: 'മഞ്ഞിനെയും ഓർമ്മയെയും വിവർത്തനം ചെയ്യുമ്പോൾ',
          excerpt: 'ലക്ഷ്യഭാഷയിൽ ഇല്ലാത്ത ഒരു കാലാവസ്ഥയെ വിവർത്തനം ചെയ്യുമ്പോൾ കല പദാനുപദ കൃത്യതയിലല്ല, മറിച്ച് മൂലകവിതയുടെ വൈകാരിക താപനില പുനഃസൃഷ്ടിക്കുന്നതിലാണ്.',
          extra1: '',
          extra2: '',
          byline: 'മെയ്-ലിംഗ് ഷൗ'
        }
      ],
      quiz: [
        { question: 'കളിമൺ ഫലകങ്ങളിൽ ധാന്യക്കണക്കുകൾ എഴുതാനായി ആദ്യം ഉപയോഗിച്ച പുരാതന ലിപി ഏതാണ്?', options: ['സുമേറിയൻ ക്യൂണിഫോം', 'കൊറിയൻ ഹംഗുൾ', 'സിറിലിക്', 'റൂണിക്'], correct: 0, explanation: 'ബി.സി.ഇ. 3200-ഓടെ ഉറൂക്കിലെ ക്ഷേത്രങ്ങളിലെ കണക്കുകൾ സൂക്ഷിക്കാനാണ് ക്യൂണിഫോം തുടങ്ങിയത്.' },
        { question: 'ഇംഗ്ലീഷിലെ “clue” (സൂചന) എന്ന വാക്കിന്റെ പഴയ അർത്ഥം എന്തായിരുന്നു?', options: ['ഒരു വടക്കുനോക്കിയന്ത്രം', 'നൂലുണ്ട (Ball of thread)', 'മെഴുകുതിരി', 'മുദ്ര'], correct: 1, explanation: 'പഴയ ഇംഗ്ലീഷിലെ “clewe” എന്നാൽ നൂലുണ്ട എന്നാണ്—ഗ്രീക്ക് പുരാണത്തിലെ ലാബിരിന്തിൽ നിന്ന് രക്ഷപ്പെടാൻ ഉപയോഗിച്ച നൂൽ.' },
        { question: 'ഉച്ചരിക്കുന്ന വായയുടെ ആകൃതി നോക്കി 1443-ൽ രൂപകല്പന ചെയ്ത ലിപി ഏതാണ്?', options: ['ജോർജിയൻ', 'അർമേനിയൻ', 'കൊറിയൻ ഹംഗുൾ', 'ദേവനാഗരി'], correct: 2, explanation: 'നാവും ചുണ്ടും തൊണ്ടയും ചലിക്കുന്ന ആകൃതിയിലാണ് ഹംഗുൾ വ്യഞ്ജനാക്ഷരങ്ങൾ നിർമ്മിച്ചിരിക്കുന്നത്.' },
        { question: '“സ്വർഗ്ഗം ഒരു വലിയ ലൈബ്രറി പോലെയായിരിക്കും എന്ന് ഞാൻ എപ്പോഴും സങ്കല്പിച്ചിട്ടുണ്ട്” എന്ന് എഴുതിയതാര്?', options: ['ഹോർഹെ ലൂയിസ് ബോർഹെസ്', 'വെർജീനിയ വൂൾഫ്', 'ഗബ്രിയേൽ ഗാർസിയ മാർക്വേസ്', 'ഒക്ടാവിയോ പാസ്'], correct: 0, explanation: 'അർജന്റീനൻ എഴുത്തുകാരനും ലൈബ്രറി ഡയറക്ടറുമായിരുന്ന ബോർഹെസിന്റെ പ്രശസ്തമായ വരിയാണിത്.' },
        { question: 'ജാപ്പനീസ് പദമായ “Tsundoku” എന്തിനെയാണ് സൂചിപ്പിക്കുന്നത്?', options: ['മരച്ചുവട്ടിലിരുന്ന് വായിക്കുന്നത്', 'പുസ്തകങ്ങൾ വാങ്ങി വായിക്കാതെ അടുക്കിവയ്ക്കുന്നത്', 'പഴയ പുസ്തകങ്ങൾ തുന്നിച്ചേർക്കുന്നത്', 'കവിത മനഃപാഠമാക്കുന്നത്'], correct: 1, explanation: 'പുസ്തകങ്ങൾ വാങ്ങി വായിക്കാതെ മേശപ്പുറത്ത് കുന്നുകൂട്ടി വയ്ക്കുന്ന പ്രിയപ്പെട്ട ശീലമാണ് Tsundoku.' }
      ],
      pairings: [
        { quote: '“പുസ്തകത്തെപ്പോലെ നമ്മെ ദൂരദേശങ്ങളിലേക്ക് കൊണ്ടുപോകുന്ന മറ്റൊരു കപ്പലില്ല.”', author: 'എമിലി ഡിക്കിൻസൺ', book: 'കാറ്റിന്റെ നിഴൽ · കാർലോസ് റൂയിസ് സാഫോൺ' },
        { quote: '“മനുഷ്യൻ ഉപയോഗിച്ചതിൽ ഏറ്റവും ശക്തമായ മരുന്ന് വാക്കുകളാണ്.”', author: 'റുഡ്‌യാർഡ് കിപ്ലിംഗ്', book: 'നഷ്ടപ്പെട്ട വാക്കുകളുടെ നിഘണ്ടു · പിപ്പ് വില്യംസ്' },
        { quote: '“പുസ്തകങ്ങളില്ലാത്ത ഒരു മുറി ആത്മാവില്ലാത്ത ശരീരം പോലെയാണ്.”', author: 'സിസറോ', book: 'ദി ലൈബ്രറി ബുക്ക് · സൂസൻ ഓർലിയൻ' },
        { quote: '“ഒരു വികാരം അതിന്റെ ചിന്തയെ കണ്ടെത്തുകയും ചിന്ത വാക്കുകളെ കണ്ടെത്തുകയും ചെയ്യുമ്പോഴാണ് കവിത ജനിക്കുന്നത്.”', author: 'റോബർട്ട് ഫ്രോസ്റ്റ്', book: 'ബ്ലൂവെറ്റ്സ് · മാഗി നെൽസൺ' },
        { quote: '“അലഞ്ഞുതിരിയുന്നവരെല്ലാം വഴിതെറ്റിയവരല്ല.”', author: 'ജെ.ആർ.ആർ. ടോൾകീൻ', book: 'ഫിക്ഷ്യോനെസ് · ഹോർഹെ ലൂയിസ് ബോർഹെസ്' },
        { quote: '“ഓരോ ഭാഷയും ജീവിതത്തെ കാണാനുള്ള ഓരോ ജാലകമാണ്.”', author: 'ഫ്രാങ്ക് സ്മിത്ത്', book: 'അദൃശ്യ നഗരങ്ങൾ · ഇറ്റാലോ കാൽവിനോ' }
      ],
      plates: [
        { id: 'photo-ml-1', title: 'ശാന്തമായ വായനാ കമാനം', location: 'അലക്സാണ്ട്രിയ പഠനമുറി', tag: 'വാസ്തുവിദ്യ', desc: 'വലിയ ലൈബ്രറി കമാനങ്ങളിലൂടെയും പുസ്തകത്തട്ടുകളിലൂടെയും കടന്നുവരുന്ന ഉച്ചവെയിൽ.', wide: true, imageUrl: '' },
        { id: 'photo-ml-2', title: 'മഷിക്കൂടും ഈറ്റപ്പേനയും', location: 'കാലിഗ്രഫി മേശ', tag: 'കല', desc: 'കൈകൊണ്ട് ചെത്തിയെടുത്ത മുളന്തൂലികയും കറുത്ത മഷിക്കൂടും.', wide: false, imageUrl: '' },
        { id: 'photo-ml-3', title: 'ചലിക്കുന്ന ലോഹ അച്ചുകൾ', location: 'മൈൻസ് പ്രസ്സ്', tag: 'അച്ചടി', desc: 'മഷി പുരട്ടാൻ തയ്യാറാക്കി വച്ചിരിക്കുന്ന അച്ചടി ബ്ലോക്കുകൾ.', wide: false, imageUrl: '' },
        { id: 'photo-ml-4', title: 'ക്യോട്ടോയിലെ മഴക്കാല പുസ്തകശാല', location: 'തെരമാച്ചി തെരുവ്', tag: 'സംസ്കാരം', desc: 'ശാന്തമായ സന്ധ്യയിൽ പുസ്തകത്തട്ടുകൾക്ക് വെളിച്ചമേകുന്ന കടലാസ് റാന്തൽ.', wide: true, imageUrl: '' },
        { id: 'photo-ml-5', title: 'പ്രഭാതവെളിച്ചവും തുറന്ന പുസ്തകവും', location: 'വായനാമേശ', tag: 'ശീലം', desc: 'പെൻസിൽ കുറിപ്പുകളുള്ള ഒരു കവിതാസമാഹാരവും ചൂടുള്ള കാപ്പിക്കപ്പും.', wide: true, imageUrl: '' },
        { id: 'photo-ml-6', title: 'ഈജിയൻ ശിലാലിഖിതം', location: 'ലിഖിത ശേഖരം', tag: 'ചരിത്രം', desc: 'ചുണ്ണാമ്പുകല്ലിൽ കൊത്തിയെടുത്ത പുരാതന ഗ്രീക്ക് അക്ഷരങ്ങൾ.', wide: false, imageUrl: '' }
      ]
    },

    hi: {
      ui: {
        'a11y.skip': 'मुख्य सामग्री पर जाएँ',
        'a11y.langLabel': 'भाषा चुनें',
        'brand.name': 'MaFolio',
        'brand.sub': 'भाषा और साहित्य',
        'nav.histories': 'इतिहास',
        'nav.learn': 'सीखें',
        'nav.poems': 'कविताएँ',
        'nav.books': 'पुस्तकें',
        'nav.thoughts': 'विचार',
        'nav.library': 'पुस्तकालय',
        'nav.photos': 'चित्रदीर्घा',
        'nav.apps': 'ऐप्स',
        'theme.orange': 'नारंगी',
        'theme.green': 'हरा',
        'theme.cream': 'क्रीम',
        'theme.mint': 'नीला',
        'hero.eyebrow': 'मलयालम · बहुभाषी मंच',
        'hero.eyebrowSub': 'अध्ययन और साहित्य',
        'hero.title': 'जहाँ जीवित भाषाएँ, प्राचीन लिपियाँ और शांत कविताएँ मिलती हैं।',
        'hero.tagline': 'भाषाओं के इतिहास, सहज पठन, शब्द-व्युत्पत्ति और विश्व भर की मौलिक कविताओं के लिए एक संपादकीय मंच।',
        'hero.ctaHistories': 'इतिहास देखें',
        'hero.ctaPoem': 'कविता भेजें',
        'hero.ctaLearn': 'शब्द प्रयोगशाला',
        'hero.ctaBooks': 'पठन कोना',
        'hero.ctaQuiz': 'साहित्य प्रश्नोत्तरी',
        'hero.ctaApps': 'भाषा ऐप्स',
        'hero.wordTag': 'आज का शब्द',
        'hero.wordLang': 'जापानी · 日本語',
        'hero.wordSpotlight': 'Komorebi',
        'hero.wordPhonetic': '/ko.mo.ɾe.bi/ · 木漏れ日',
        'hero.wordMeaning': 'पेड़ों की पत्तियों से छनकर आती कोमल धूप—रोशनी और छाया के इस संगम के लिए एक अनूठा जापानी शब्द।',
        'hero.quoteTag': 'हाशिये की टिप्पणी',
        'hero.quoteCount': '42 चयनित प्रविष्टियाँ',
        'hero.quoteText': '“भाषा एक ऐसा नगर है जिसके निर्माण में हर मनुष्य ने एक पत्थर जोड़ा है।”',
        'hero.quoteAuthor': '— राल्फ वाल्डो इमर्सन',
        'histories.kicker': '01 · भाषायी परंपरा',
        'histories.title': 'लिपि और वाणी का इतिहास',
        'histories.intro': 'जानिए कैसे मिट्टी की पट्टिकाओं, फ़िनीशियन व्यापार मार्गों और मुद्रण ने मानव स्मृति को आकार दिया।',
        'histories.shiftLabel': 'प्रमुख परिवर्तन',
        'histories.legacyLabel': 'विरासत',
        'histories.prev': '← पिछला युग',
        'histories.next': 'अगला युग →',
        'learn.kicker': '02 · भाषा शाला',
        'learn.title': 'अध्ययन केंद्र और व्युत्पत्ति',
        'filter.all': 'सभी',
        'learn.filterEtymology': 'व्युत्पत्ति',
        'learn.filterUntranslatable': 'अनूठे शब्द',
        'learn.filterScript': 'लिपियाँ',
        'learn.reveal': 'कहानी पढ़ें ↓',
        'learn.hide': 'छिपाएँ ↑',
        'books.kicker': '03 · चयनित शेल्फ़',
        'books.title': 'पुस्तकें और पठन कोना',
        'books.catHistory': 'इतिहास',
        'books.catPoetry': 'कविता',
        'books.catFiction': 'कथा',
        'books.catLinguistics': 'भाषाविज्ञान',
        'books.save': '+ सूची में जोड़ें',
        'books.saved': '✓ पठन सूची में',
        'poems.kicker': '04 · मुक्त काव्य मंच',
        'poems.title': 'कविताएँ और पाठक रचनाएँ',
        'poems.intro': 'संकलन की कविताएँ पढ़ें या अपनी कविता यहाँ जोड़ें। आपकी रचनाएँ ब्राउज़र में सहेजी जाती हैं।',
        'poems.formTitle': 'कविता प्रस्तुत करें',
        'poems.formSub': 'किसी भी भाषा में अपनी पंक्तियाँ साझा करें।',
        'poems.labelTitle': 'कविता का शीर्षक',
        'poems.phTitle': 'जैसे: आँगन की बारिश',
        'poems.labelAuthor': 'रचनाकार',
        'poems.phAuthor': 'आपका नाम',
        'poems.labelLanguage': 'भाषा',
        'poems.phLanguage': 'जैसे: हिन्दी, മലയാളം, English',
        'poems.labelBody': 'कविता',
        'poems.phBody': 'अपनी पंक्तियाँ यहाँ लिखें...',
        'poems.submitBtn': 'काव्य दीवार पर प्रकाशित करें',
        'poems.wallHint': 'सेरिफ़ संस्करण · स्थानीय संग्रह',
        'poems.readerBadge': 'पाठक की रचना',
        'poems.featuredBadge': '★ विशेष चयन',
        'poems.hiddenBadge': 'छिपा हुआ',
        'poems.removeBtn': 'हटाएँ',
        'poems.countWord': 'कविताएँ',
        'poems.errTitle': 'कृपया कम से कम 2 अक्षरों का शीर्षक लिखें।',
        'poems.errAuthor': 'कृपया रचनाकार का नाम लिखें।',
        'poems.errLanguage': 'कृपया भाषा लिखें।',
        'poems.errBody': 'कृपया कम से कम 10 अक्षरों की कविता लिखें।',
        'poems.successMsg': 'आपकी कविता काव्य दीवार पर जोड़ दी गई है!',
        'thoughts.kicker': '05 · निबंध और टिप्पणियाँ',
        'thoughts.title': 'विचार और चिंतन',
        'thoughts.intro': 'अनुवाद, धीमे पठन और विराम चिह्नों के संगीत पर संक्षिप्त लेख।',
        'thoughts.readMore': 'पूरा लेख पढ़ें ↓',
        'thoughts.readLess': 'संक्षिप्त करें ↑',
        'library.kicker': '06 · पुस्तकालय मनोरंजन',
        'library.title': 'पुस्तकालय और खेल',
        'library.intro': 'शब्द-व्युत्पत्ति और विश्व साहित्य पर अपना ज्ञान परखें, या आज के लिए एक पुस्तक और उद्धरण चुनें।',
        'library.quizTag': 'साहित्य और भाषा क्विज़',
        'library.quizReset': 'फिर से शुरू करें',
        'library.quizNext': 'अगला प्रश्न →',
        'library.quizFinish': 'क्विज़ समाप्त करें',
        'library.scorePrefix': 'अंक:',
        'library.questionWord': 'प्रश्न',
        'library.quizDoneTitle': 'क्विज़ पूर्ण हुआ',
        'library.quizDoneScore': 'आपके अंक: {score} / {total}',
        'library.quizHigh': 'शानदार! लिपियों और कहानियों की आपकी समझ गहरी है।',
        'library.quizLow': 'जिज्ञासा ही शुरुआत है। फिर से खेलने के लिए रीसेट दबाएँ।',
        'library.correctPrefix': 'सही —',
        'library.wrongPrefix': 'सही नहीं —',
        'library.genTag': 'संयोग पटल',
        'library.genMeta': 'चयनित संग्रह',
        'library.genTitle': 'पुस्तक और उद्धरण चुनें',
        'library.genSub': 'समझ नहीं आ रहा आज क्या पढ़ें? पुस्तकालय से एक युग्म निकालें।',
        'library.pairedLabel': 'चयनित पुस्तक:',
        'library.genBtn': '✦ नया युग्म निकालें',
        'photos.kicker': '07 · दृश्य संग्रह',
        'photos.title': 'सांस्कृतिक और साहित्यिक दीर्घा',
        'photos.intro': 'पठन कक्षों, मुद्रण ब्लॉकों, दावातों और शांत पुस्तकालयों के दृश्य अध्ययन। बड़ा देखने के लिए क्लिक करें।',
        'photos.prev': '← पिछला',
        'photos.next': 'अगला →',
        'footer.name': 'MaFolio — साहित्य, भाषा और संस्कृति केंद्र',
        'footer.note': 'मलयालम, हिन्दी, जर्मन, अंग्रेज़ी और फ़्रेंच में उपलब्ध।',
        'footer.top': 'ऊपर जाएँ ↑',
        'apps.kicker': '08 · रोज़मर्रा के सहायक',
        'apps.title': 'मिनी भाषा ऐप्स',
        'apps.intro': 'लिखने और सीखने के तीन सरल सहायक—कठिन वाक्यों को आसान बनाएँ, कविता सँवारें या शब्दों की जड़ें जानें।',
        'apps.jargon.badge': 'सरल भाषा',
        'apps.jargon.tag': 'आसान रूप + 3 बिंदु',
        'apps.jargon.title': 'जटिल भाषा अनुवादक',
        'apps.jargon.desc': 'कठिन या औपचारिक वाक्यों को सरल, सहज भाषा और 3 संक्षिप्त बिंदुओं में बदलता है।',
        'apps.jargon.open': 'अनुवादक खोलें',
        'apps.jargon.modalDesc': 'आसान रूपांतरण और 3 मुख्य बिंदु पाने के लिए नीचे अपना वाक्य लिखें या नमूना चुनें।',
        'apps.jargon.label': 'सरल करने के लिए पाठ',
        'apps.jargon.placeholder': 'कोई औपचारिक ईमेल, नियम या कठिन वाक्य यहाँ लिखें...',
        'apps.jargon.action': 'पाठ सरल करें',
        'apps.jargon.sample1Label': 'औपचारिक ईमेल वाक्य',
        'apps.jargon.sample1Value': 'Pursuant to our earlier communication, please be advised that we are unable to expedite your reimbursement request prior to the conclusion of the quarterly fiscal audit.',
        'apps.jargon.sample2Label': 'नियम सूचना वाक्य',
        'apps.jargon.sample2Value': 'Failure to remit the requisite documentation within the stipulated timeframe may result in the temporary suspension of portal privileges.',
        'apps.poem.badge': 'सौम्य संपादक',
        'apps.poem.tag': 'आपकी आवाज़ सुरक्षित',
        'apps.poem.title': 'तुरंत कविता परीक्षक',
        'apps.poem.desc': 'कवि की अपनी शैली बचाए रखते हुए वर्तनी, व्याकरण और लय के लिए कोमल सुझाव देता है।',
        'apps.poem.open': 'परीक्षक खोलें',
        'apps.poem.modalDesc': 'अपनी मूल आवाज़ बचाए रखते हुए कविता की वर्तनी और प्रवाह जाँचें।',
        'apps.poem.label': 'आपकी कविता की पंक्तियाँ',
        'apps.poem.placeholder': 'कविता का एक छंद या पूरी रचना यहाँ लिखें...',
        'apps.poem.action': 'कविता जाँचें',
        'apps.poem.sample1Label': '4-पंक्ति अंग्रेज़ी छंद',
        'apps.poem.sample1Value': 'Morning light spills across the quiet windowsill,\nwhere two sparrows argue about crumbs.\ni forgot to recieve the note last night,\nand the wind turned three pages for me.',
        'apps.poem.sample2Label': 'चिंतनशील दोहा',
        'apps.poem.sample2Value': 'बारिश के बाद नीम की छाँव तले,\nआँगन की बूँदें आसमान का टुकड़ा थामे हैं।',
        'apps.roots.badge': '5 भाषाएँ',
        'apps.roots.tag': 'मूल और स्मृति सूत्र',
        'apps.roots.title': 'त्वरित शब्द मूल',
        'apps.roots.desc': 'मलयालम, अंग्रेज़ी, फ़्रेंच, जर्मन या स्पेनिश का कोई भी शब्द डालकर उसकी जड़ और याद रखने की तरकीब जानें।',
        'apps.roots.open': 'शब्द जड़ें देखें',
        'apps.roots.modalDesc': 'मलयालम, अंग्रेज़ी, फ़्रेंच, जर्मन या स्पेनिश का कोई भी शब्द लिखें।',
        'apps.roots.label': 'शब्द लिखें',
        'apps.roots.placeholder': 'जैसे: Coir (കയർ), Saudade, Papillon, Fernweh, Sobremesa...',
        'apps.roots.action': 'शब्द खोजें',
        'apps.roots.sample1Label': 'Coir (കയർ)',
        'apps.roots.sample1Value': 'Coir (കയർ)',
        'apps.roots.sample2Label': 'Saudade',
        'apps.roots.sample2Value': 'Saudade',
        'apps.modal.trySample': 'नमूना आज़माएँ:',
        'apps.modal.copy': 'कॉपी करें',
        'apps.modal.copied': 'कॉपी हो गया!',
        'apps.modal.reset': 'रीसेट',
        'apps.modal.closeLabel': 'मिनी ऐप बंद करें',
        'apps.modal.working': 'प्रक्रिया जारी...',
        'apps.modal.mockBadge': 'मॉक मोड',
        'apps.modal.liveBadge': 'लाइव सहायक',
        'apps.modal.errEmpty': 'कृपया कुछ लिखें या ऊपर दिया गया नमूना चुनें।',
        'apps.modal.errSpam': 'अनुरोध रोक दिया गया।',
        'apps.modal.errFailed': 'सहायक सेवा अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद प्रयास करें।'
      },
      timeline: [
        { era: '3200 ई.पू.', shortLabel: 'कीलाक्षर', glyph: '𒀀', region: 'मेसोपोटामिया', script: 'सुमेरियाई क्यूनीफॉर्म', heading: 'गीली मिट्टी पर कीलाक्षर', summary: 'उरुक के मंदिरों में अनाज के हिसाब से शुरू हुई यह लिपि आगे चलकर गिलगमेश जैसे महाकाव्यों को दर्ज करने में सक्षम हुई।', shift: 'चित्रलिपि से ध्वनि-लिपि', legacy: 'अक्कादियन और प्राचीन फ़ारसी में अपनाई गई' },
        { era: '1050 ई.पू.', shortLabel: 'फ़िनीशियन', glyph: '𐤀', region: 'भूमध्यसागर', script: 'फ़िनीशियन वर्णमाला', heading: 'समुद्र पार करते बाईस अक्षर', summary: 'समुद्री व्यापारियों ने सैकड़ों प्रतीकों को सरल 22 व्यंजनों में समेटा, जिसे यात्रा के दौरान भी आसानी से सीखा जा सकता था।', shift: 'सरल व्यंजन वर्णमाला', legacy: 'ग्रीक, लैटिन और अरबी लिपियों की जननी' },
        { era: '800 ई.', shortLabel: 'बगदाद', glyph: 'قلم', region: 'बगदाद', script: 'शास्त्रीय अरबी सुलेख', heading: 'महान अनुवाद आंदोलन', summary: 'विद्वानों ने यूनानी दर्शन और संस्कृत खगोलशास्त्र का अरबी में अनुवाद किया और सुलेख को विचार की कला बना दिया।', shift: 'बहुभाषी संगम', legacy: 'प्राचीन विज्ञान और काव्य का संरक्षण' },
        { era: '1443 ई.', shortLabel: 'हंगुल', glyph: '한', region: 'कोरिया', script: 'हंगुल लिपि', heading: 'मुख के आकार से बने अक्षर', summary: 'राजा सेजोंग ने ऐसी लिपि बनवाई जिसके व्यंजन बोलते समय जीभ और होंठों के आकार की नकल करते हैं।', shift: 'ध्वन्यात्मक वैज्ञानिक लिपि', legacy: 'विश्व की सबसे सुव्यवस्थित लिपियों में एक' },
        { era: '1450 ई.', shortLabel: 'मुद्रण', glyph: '¶', region: 'यूरोप', script: 'चल-प्रकार मुद्रण', heading: 'चर्मपत्र से लोकभाषा की छपाई तक', summary: 'धातु के चल टाइपों ने उपन्यासों, पत्रिकाओं और कविताओं को आम पाठकों तक तेजी से पहुँचाया।', shift: 'हस्तलिखित से मानक मुद्रण', legacy: 'आधुनिक वर्तनी की नींव' },
        { era: '21वीं सदी', shortLabel: 'पुनरुत्थान', glyph: 'अ', region: 'वैश्विक', script: 'डिजिटल भाषा अभिलेख', heading: 'स्क्रीन पर लौटती जीवित आवाज़ें', summary: 'यूनिकोड और क्षेत्रीय कीबोर्ड की मदद से सैकड़ों प्राचीन और स्थानीय लिपियाँ आज डिजिटल संवाद में जीवित हैं।', shift: 'मौखिक से डिजिटल प्रवाह', legacy: '160 से अधिक लिपियाँ यूनिकोड में' }
      ],
      learnCards: [
        { category: 'etymology', label: 'व्युत्पत्ति', lang: 'लैटिन → अंग्रेज़ी', term: 'Salary', origin: 'लैटिन salarium (“नमक का धन”)', teaser: 'मासिक वेतन का संबंध मेज़ के नमक से कैसे जुड़ा?', detail: 'रोमन सैनिकों को नमक खरीदने के लिए मिलने वाले भत्ते salarium से अंग्रेज़ी शब्द Salary निकला।', example: 'सजातीय शब्द: sal (स्पेनिश), sel (फ़्रेंच), salad।' },
        { category: 'untranslatable', label: 'अनूठा शब्द', lang: 'पुर्तगाली', term: 'Saudade', origin: 'लैटिन solitas (“एकांत”)', teaser: 'एक मीठी-तीखी उदासी और गहरी याद का संगम।', detail: 'किसी बीते समय या व्यक्ति की कोमल याद जिसमें पीड़ा के साथ कृतज्ञता भी छिपी हो।', example: '“Tenho saudades dos verões antigos.”' },
        { category: 'script', label: 'लिपि', lang: 'लैटिन → मुद्रण', term: 'Ampersand (&)', origin: 'लैटिन “et” का संयुक्त रूप', teaser: 'दो छोटे लैटिन अक्षर कैसे एक सुंदर चिह्न बने?', detail: 'रोमन लिपिकों ने e और t को एक ही प्रवाह में जोड़ा, जो बाद में & चिह्न बना।', example: 'इटैलिक फ़ॉन्ट में E + T की झलक साफ दिखती है।' },
        { category: 'etymology', label: 'व्युत्पत्ति', lang: 'अरबी → अंग्रेज़ी', term: 'Cipher', origin: 'अरबी ṣifr (صفر, “शून्य”)', teaser: '‘शून्य’ का अर्थ रखने वाला शब्द गुप्त कोड कैसे बन गया?', detail: 'मध्यकालीन यूरोप में शून्य की अवधारणा इतनी रहस्यमयी लगी कि cifra का अर्थ गुप्त लेखन हो गया।', example: 'इसी मूल से “zero” शब्द भी आया।' },
        { category: 'untranslatable', label: 'अनूठा शब्द', lang: 'डेनिश / नॉर्वेजियन', term: 'Forelsket', origin: 'उत्तरी जर्मेनिक', teaser: 'प्रेम के बिल्कुल शुरुआती क्षणों की अद्भुत उमंग।', detail: 'जब किसी के प्रति आकर्षण अभी नया और पंख जैसा हल्का होता है, उस भाव को Forelsket कहते हैं।', example: 'गहरे प्रेम “elsker” से भिन्न।' },
        { category: 'script', label: 'लिपि', lang: 'यूनानी शिलालेख', term: 'Boustrophedon', origin: '“जैसे बैल खेत जोतता है”', teaser: 'हर दूसरी पंक्ति में दिशा बदलने वाला प्राचीन लेखन।', detail: 'एक पंक्ति बाएँ से दाएँ और अगली दाएँ से बाएँ लिखी जाती थी ताकि पढ़ने वाले की नज़र टूटे नहीं।', example: 'अक्षर भी हर मोड़ पर पलट जाते थे।' }
      ],
      books: [
        { id: 'book-1', title: 'Empires of the Word', author: 'निकोलस ऑस्टलर', category: 'History', catLabel: 'इतिहास', year: '2005', color: '#14532D', coverUrl: '', review: 'एक विस्तृत भाषायी इतिहास जो दिखाता है कि कुछ भाषाएँ महाद्वीपों पर छा जाती हैं और कुछ चुपचाप विलीन हो जाती हैं।' },
        { id: 'book-2', title: 'Devotions', author: 'मैरी ऑलिवर', category: 'Poetry', catLabel: 'कविता', year: '2017', color: '#C62828', coverUrl: '', review: 'नदियों, पक्षियों और गहन अवलोकन पर स्पष्ट कविताएँ—सरल भाषा की अनोखी चमक।' },
        { id: 'book-3', title: 'Invisible Cities', author: 'इतालो काल्विनो', category: 'Fiction', catLabel: 'कथा', year: '1972', color: '#1E40AF', coverUrl: '', review: 'मार्को पोलो द्वारा कुबलई खान को सुनाए गए पचपन काल्पनिक शहरों की काव्यात्मक गाथा।' },
        { id: 'book-4', title: 'Through the Language Glass', author: 'गाय डॉयचर', category: 'Linguistics', catLabel: 'भाषाविज्ञान', year: '2010', color: '#7C4A1E', coverUrl: '', review: 'कैसे रंग और दिशा के शब्द दुनिया को देखने के हमारे नजरिये को प्रभावित करते हैं।' },
        { id: 'book-5', title: 'पक्षियों की सभा', author: 'फ़रीदुद्दीन अत्तार', category: 'Poetry', catLabel: 'कविता', year: '1177', color: '#9A4816', coverUrl: '', review: 'तीस पक्षियों की सात घाटियों की आध्यात्मिक यात्रा पर आधारित प्रसिद्ध फ़ारसी काव्य।' },
        { id: 'book-6', title: 'The Name of the Rose', author: 'उम्बर्टो इको', category: 'Fiction', catLabel: 'कथा', year: '1980', color: '#2B1D0E', coverUrl: '', review: 'एक मध्यकालीन मठ के भूलभुलैया पुस्तकालय और खोई पांडुलिपियों के इर्द-गिर्द बुना रहस्य।' }
      ],
      starterPoems: [
        { id: 'seed-1', title: 'बारिश का शब्दकोश', author: 'क्लारा लिंडक्विस्ट', language: 'हिन्दी', body: 'हर छत तूफ़ान का अनुवाद अलग करती है—\nटिन तेज़ लय में बहस करता है,\nछप्पर चुपचाप ताल पी लेता है,\nऔर पत्थर केवल ठंडे विराम चिह्न रखता है।', approved: true, featured: true },
        { id: 'seed-2', title: 'संध्या के कागज़ के लालटेन', author: 'हारुकी सातो', language: 'जापानी अनुवाद', body: 'देवदार की दो गलियों के बीच\nअक्टूबर में स्याही धीरे सूखती है;\nएक ही कूँची नदी को थामे रहती है\nनाविक के घर लौटने के बाद भी।', approved: true, featured: false },
        { id: 'seed-3', title: 'चाय और हाशिया', author: 'नादिया कुरैशी', language: 'उर्दू / हिन्दी', body: 'इलायची की भाप पन्ना बयालीस पर उठती है,\nजहाँ 1998 में किसी ने रेखा खींची थी।\nअट्ठाईस सर्दियों के पार\nदो अजनबी एक ही अनुच्छेद साझा करते हैं।', approved: true, featured: false },
        { id: 'seed-4', title: 'भूला हुआ व्यंजन', author: 'मातेओ अल्वारेज़', language: 'Español', body: 'En la esquina de una vieja biblioteca\nduerme una letra que nadie pronuncia;\nguarda el peso exacto de una promesa\nhecha en voz baja.', approved: true, featured: false }
      ],
      thoughts: [
        {
          id: 'th-1',
          type: 'lead',
          tag: 'प्रमुख लेख',
          readTime: '4 मिनट पठन',
          title: 'विराम चिह्नों का अनूदित न होने वाला संगीत',
          excerpt: 'वाक्य रचना बदलने से पहले ही विराम चिह्न बता देते हैं कि कोई संस्कृति पन्ने पर कैसे सांस लेती है—जैसे स्पेनिश का उल्टा प्रश्नचिह्न या संस्कृत का दण्ड।',
          extra1: 'प्राचीन यूनानी शिलालेखों में शब्दों के बीच खाली स्थान नहीं होते थे, इसलिए पाठक को विचार समझने के लिए शब्दों को ज़ोर से पढ़ना पड़ता था।',
          extra2: 'हर अल्पविराम और डैश मौन के लिए एक छोटा निर्देश है। ध्यान से पढ़ना उन विरामों का सम्मान करना है।',
          byline: 'एलेना वैंस · अंक 14'
        },
        {
          id: 'th-2',
          type: 'quote',
          tag: 'टिप्पणी',
          readTime: '',
          title: '',
          excerpt: '“दूसरी भाषा सीखना केवल दूसरा शब्दकोश पाना नहीं, बल्कि दूसरी आत्मा को जानना है।”',
          extra1: 'व्याकरण केवल नियम नहीं, संवेदना का भी वाहक है।',
          extra2: '',
          byline: ''
        },
        {
          id: 'th-3',
          type: 'note',
          tag: 'चिंतन',
          readTime: '2 मिनट पठन',
          title: 'पेंसिल से रेखांकन करने की कला',
          excerpt: 'किताब के हाशिये पर बना एक पेंसिल चिह्न भविष्य के स्वयं को लिखा पत्र है—इस बात का प्रमाण कि आप उस पंक्ति पर कभी ठहरे थे।',
          extra1: '',
          extra2: '',
          byline: 'तारिक अल-मंसूर'
        },
        {
          id: 'th-4',
          type: 'note',
          tag: 'अनुवाद',
          readTime: '3 मिनट पठन',
          title: 'बर्फ़ और स्मृति का अनुवाद',
          excerpt: 'अनुवाद की कला शाब्दिक समानता में नहीं, बल्कि मूल कविता के भावनात्मक ताप को फिर से जीवित करने में है।',
          extra1: '',
          extra2: '',
          byline: 'मेई-लिंग झोउ'
        }
      ],
      quiz: [
        { question: 'किस प्राचीन लिपि की शुरुआत मिट्टी पर अनाज का हिसाब लिखने से हुई थी?', options: ['सुमेरियाई क्यूनीफॉर्म', 'कोरियाई हंगुल', 'सिरिलिक', 'रूनिक'], correct: 0, explanation: '3200 ई.पू. के आसपास उरुक में जौ और अनाज के रिकॉर्ड के लिए कीलाक्षर बने।' },
        { question: 'अंग्रेज़ी शब्द “clue” का मूल अर्थ क्या था?', options: ['पीतल का कंपास', 'धागे का गोला', 'मोमबत्ती की बत्ती', 'मोहर'], correct: 1, explanation: 'पुराने अंग्रेज़ी शब्द “clewe” का अर्थ धागे का गोला था (भूलभुलैया से निकलने वाला धागा)।' },
        { question: '1443 में किस लिपि के व्यंजन बोलने वाले मुख के आकार पर बनाए गए?', options: ['जॉर्जियाई', 'अर्मेनियाई', 'कोरियाई हंगुल', 'देवनागरी'], correct: 2, explanation: 'हंगुल के मूल व्यंजन जीभ, दाँत और गले की आकृति दर्शाते हैं।' },
        { question: '“मैंने हमेशा कल्पना की है कि स्वर्ग एक तरह का पुस्तकालय होगा” — किसने लिखा?', options: ['जॉर्ज लुइस बोर्हेस', 'वर्जीनिया वुल्फ़', 'गैब्रियल गार्सिया मार्केज़', 'ओक्टावियो पाज़'], correct: 0, explanation: 'अर्जेंटीना के महान लेखक बोर्हेस की प्रसिद्ध पंक्ति।' },
        { question: 'जापानी शब्द “Tsundoku” का क्या अर्थ है?', options: ['पेड़ों के नीचे पढ़ना', 'किताबें खरीदकर बिना पढ़े ढेर लगाना', 'फटी किताबें जोड़ना', 'कविता कंठस्थ करना'], correct: 1, explanation: 'किताबें खरीदने और उन्हें मेज़ पर संजोकर रखते जाने की प्यारी आदत।' }
      ],
      pairings: [
        { quote: '“पुस्तक जैसा कोई जहाज़ नहीं जो हमें दूर देशों की सैर करा दे।”', author: 'एमिली डिकिंसन', book: 'हवा की परछाईं · कार्लोस रुइज़ ज़ाफ़ॉन' },
        { quote: '“शब्द मानवजाति द्वारा उपयोग की जाने वाली सबसे शक्तिशाली औषधि हैं।”', author: 'रुडयार्ड किपलिंग', book: 'खोए शब्दों का शब्दकोश · पिप विलियम्स' },
        { quote: '“पुस्तकों के बिना कमरा बिना आत्मा के शरीर जैसा है।”', author: 'सिसरो', book: 'द लाइब्रेरी बुक · सुज़ैन ऑरलियन' },
        { quote: '“कविता तब जन्म लेती है जब भाव को विचार और विचार को शब्द मिल जाएँ।”', author: 'रॉबर्ट फ्रॉस्ट', book: 'ब्लूएट्स · मैगी नेल्सन' },
        { quote: '“भटकने वाले सभी लोग खोए हुए नहीं होते।”', author: 'जे.आर.आर. टोल्किन', book: 'फ़िक्शियोनेस · जॉर्ज लुइस बोर्हेस' },
        { quote: '“हर भाषा दुनिया को देखने का एक नया झरोखा है।”', author: 'फ़्रैंक स्मिथ', book: 'अदृश्य शहर · इतालो काल्विनो' }
      ],
      plates: [
        { id: 'photo-hi-1', title: 'शांत पठन मेहराब', location: 'अलेक्ज़ान्द्रिया कक्ष', tag: 'वास्तुकला', desc: 'ऊँची मेहराबों और पुस्तकों की अलमारियों पर पड़ती दोपहर की सुनहरी धूप।', wide: true, imageUrl: '' },
        { id: 'photo-hi-2', title: 'दावात और सरकंडे की कलम', location: 'सुलेख मेज़', tag: 'शिल्प', desc: 'हाथ से तराशी गई बांस की कलम और स्लेट की दावात।', wide: false, imageUrl: '' },
        { id: 'photo-hi-3', title: 'चल धातु टाइप', location: 'मोंज़ मुद्रणालय', tag: 'मुद्रण', desc: 'ताज़ी स्याही की प्रतीक्षा में सजे सीसे के अक्षर ब्लॉक।', wide: false, imageUrl: '' },
        { id: 'photo-hi-4', title: 'क्योटो की बरसाती किताबों की दुकान', location: 'तेरामाची गली', tag: 'संस्कृति', desc: 'शांत शाम में देवदार की अलमारियों को रोशन करती कागज़ की लालटेन।', wide: true, imageUrl: '' },
        { id: 'photo-hi-5', title: 'सुबह की धूप और खुली किताब', location: 'प्रातः मेज़', tag: 'दैनिकी', desc: 'पेंसिल के निशानों से सजी कविता की किताब और कॉफ़ी का प्याला।', wide: true, imageUrl: '' },
        { id: 'photo-hi-6', title: 'ईजियन शिलालेख', location: 'अभिलेख कक्ष', tag: 'इतिहास', desc: 'चूना पत्थर पर उकेरे गए प्राचीन यूनानी अक्षर।', wide: false, imageUrl: '' }
      ]
    },

    de: {
      ui: {
        'a11y.skip': 'Zum Inhalt springen',
        'a11y.langLabel': 'Sprache wählen',
        'brand.name': 'MaFolio',
        'brand.sub': 'Sprache & Literatur',
        'nav.histories': 'Geschichte',
        'nav.learn': 'Lernen',
        'nav.poems': 'Gedichte',
        'nav.books': 'Bücher',
        'nav.thoughts': 'Gedanken',
        'nav.library': 'Bibliothek',
        'nav.photos': 'Galerie',
        'nav.apps': 'Applis',
        'theme.orange': 'Orange',
        'theme.green': 'Grün',
        'theme.cream': 'Creme',
        'theme.mint': 'Minze',
        'hero.eyebrow': 'Malayalam · Mehrsprachige Plattform',
        'hero.eyebrowSub': 'Lernen & Literatur',
        'hero.title': 'Wo lebendige Sprachen, alte Schriften und stille Verse sich begegnen.',
        'hero.tagline': 'Ein redaktioneller Zufluchtsort für Sprachgeschichte, langsames Lesen, Etymologie und Gedichte aus aller Welt.',
        'hero.ctaHistories': 'Geschichte entdecken',
        'hero.ctaPoem': 'Gedicht einreichen',
        'hero.ctaLearn': 'Wortlabor',
        'hero.ctaBooks': 'Leseecke',
        'hero.ctaQuiz': 'Literatur-Quiz',
        'hero.ctaApps': 'Mini-Apps',
        'hero.wordTag': 'Wort des Tages',
        'hero.wordLang': 'Japanisch · 日本語',
        'hero.wordSpotlight': 'Komorebi',
        'hero.wordPhonetic': '/ko.mo.ɾe.bi/ · 木漏れ日',
        'hero.wordMeaning': 'Sonnenlicht, das sanft durch Baumblätter fällt—ein einziges Wort für das Spiel aus Licht und Schatten.',
        'hero.quoteTag': 'Randnotiz',
        'hero.quoteCount': '42 kuratierte Beiträge',
        'hero.quoteText': '„Eine Sprache ist eine Stadt, zu deren Bau jeder Mensch einen Stein beigetragen hat.“',
        'hero.quoteAuthor': '— Ralph Waldo Emerson',
        'histories.kicker': '01 · Sprachliche Herkunft',
        'histories.title': 'Geschichte von Schrift & Sprache',
        'histories.intro': 'Verfolgen Sie, wie Tontafeln, phönizische Handelsrouten und der Buchdruck unser Gedächtnis formten.',
        'histories.shiftLabel': 'Schlüsselwandel',
        'histories.legacyLabel': 'Vermächtnis',
        'histories.prev': '← Vorherige Epoche',
        'histories.next': 'Nächste Epoche →',
        'learn.kicker': '02 · Sprach-Atelier',
        'learn.title': 'Lernhub & Etymologie',
        'filter.all': 'Alle',
        'learn.filterEtymology': 'Etymologie',
        'learn.filterUntranslatable': 'Unübersetzbar',
        'learn.filterScript': 'Schriften',
        'learn.reveal': 'Geschichte zeigen ↓',
        'learn.hide': 'Ausblenden ↑',
        'books.kicker': '03 · Kuratierte Regale',
        'books.title': 'Bücher & Leseecke',
        'books.catHistory': 'Geschichte',
        'books.catPoetry': 'Lyrik',
        'books.catFiction': 'Belletristik',
        'books.catLinguistics': 'Linguistik',
        'books.save': '+ Auf die Leseliste',
        'books.saved': '✓ Gespeichert',
        'poems.kicker': '04 · Offene Gedichtwand',
        'poems.title': 'Gedichte & Einsendungen',
        'poems.intro': 'Lesen Sie Verse aus unserer Anthologie oder heften Sie Ihr eigenes Gedicht an die Wand (lokal gespeichert).',
        'poems.formTitle': 'Gedicht einreichen',
        'poems.formSub': 'Teilen Sie Verse in jeder beliebigen Sprache.',
        'poems.labelTitle': 'Titel des Gedichts',
        'poems.phTitle': 'z. B. Regen über dem Hof',
        'poems.labelAuthor': 'Autor:in',
        'poems.phAuthor': 'Ihr Name oder Pseudonym',
        'poems.labelLanguage': 'Sprache',
        'poems.phLanguage': 'z. B. Deutsch, മലയാളം',
        'poems.labelBody': 'Gedichttext',
        'poems.phBody': 'Schreiben Sie Ihre Strophen hier...',
        'poems.submitBtn': 'An der Wand veröffentlichen',
        'poems.wallHint': 'Serif-Ausgabe · Lokal gespeichert',
        'poems.readerBadge': 'Leserbeitrag',
        'poems.featuredBadge': '★ Empfohlen',
        'poems.hiddenBadge': 'Entwurf',
        'poems.removeBtn': 'Entfernen',
        'poems.countWord': 'Gedichte',
        'poems.errTitle': 'Bitte geben Sie einen Titel (mind. 2 Zeichen) ein.',
        'poems.errAuthor': 'Bitte geben Sie einen Namen ein.',
        'poems.errLanguage': 'Bitte nennen Sie die Sprache.',
        'poems.errBody': 'Bitte schreiben Sie mindestens 10 Zeichen.',
        'poems.successMsg': 'Ihr Gedicht wurde an die Lesewand geheftet!',
        'thoughts.kicker': '05 · Marginalien & Essays',
        'thoughts.title': 'Gedanken & Reflexionen',
        'thoughts.intro': 'Kurze Notizen über Übersetzung, Aufmerksamkeit und die Musik der Zeichensetzung.',
        'thoughts.readMore': 'Vollständig lesen ↓',
        'thoughts.readLess': 'Einklappen ↑',
        'library.kicker': '06 · Salon & Spiel',
        'library.title': 'Bibliotheks-Unterhaltung',
        'library.intro': 'Testen Sie Ihr Wissen über Etymologie und Weltliteratur oder ziehen Sie eine zufällige Leseempfehlung.',
        'library.quizTag': 'Literatur- & Wort-Quiz',
        'library.quizReset': 'Neu starten',
        'library.quizNext': 'Nächste Frage →',
        'library.quizFinish': 'Quiz beenden',
        'library.scorePrefix': 'Punkte:',
        'library.questionWord': 'Frage',
        'library.quizDoneTitle': 'Quiz beendet',
        'library.quizDoneScore': 'Ihr Ergebnis: {score} von {total}!',
        'library.quizHigh': 'Wahre Sprachliebhaber: Ihr Gespür für Schriften und Geschichten ist scharf.',
        'library.quizLow': 'Neugier ist der halbe Weg. Klicken Sie auf Neu starten für eine neue Runde.',
        'library.correctPrefix': 'Richtig —',
        'library.wrongPrefix': 'Knapp daneben —',
        'library.genTag': 'Zufallstisch',
        'library.genMeta': 'Kuratiertes Archiv',
        'library.genTitle': 'Buch & Zitat ziehen',
        'library.genSub': 'Unsicher, was Sie heute Abend öffnen sollen? Ziehen Sie ein literarisches Paar.',
        'library.pairedLabel': 'Passendes Buch:',
        'library.genBtn': '✦ Neues Paar ziehen',
        'photos.kicker': '07 · Visuelles Archiv',
        'photos.title': 'Kultur- & Literaturgalerie',
        'photos.intro': 'Visuelle Studien von Lesesälen, Bleisatz, Tuschsteinen und stillen Bibliotheken. Zum Vergrößern anklicken.',
        'photos.prev': '← Zurück',
        'photos.next': 'Weiter →',
        'footer.name': 'MaFolio — Zentrum für Literatur, Sprache & Kultur',
        'footer.note': 'Verfügbar auf Malayalam, Hindi, Deutsch, Englisch & Französisch.',
        'footer.top': 'Nach oben ↑',
        'apps.kicker': '08 · Alltagshilfen',
        'apps.title': 'Mini-Sprach-Apps',
        'apps.intro': 'Drei kleine, freundliche Schreibhelfer zum sofortigen Ausprobieren—komplizierte Texte vereinfachen, Gedichte sanft prüfen oder Wortwurzeln entdecken.',
        'apps.jargon.badge': 'Klartext',
        'apps.jargon.tag': 'Umschreiben + 3 Punkte',
        'apps.jargon.title': 'Fachjargon-Übersetzer',
        'apps.jargon.desc': 'Verwandelt steife oder komplizierte Texte in herzliches Alltagsdeutsch samt 3-Punkte-Überblick.',
        'apps.jargon.open': 'Übersetzer öffnen',
        'apps.jargon.modalDesc': 'Fügen Sie steife Formulierungen ein oder testen Sie einen Beispielsatz.',
        'apps.jargon.label': 'Text zum Vereinfachen',
        'apps.jargon.placeholder': 'E-Mail-Satz, Hinweis oder komplizierten Text hier einfügen...',
        'apps.jargon.action': 'Text vereinfachen',
        'apps.jargon.sample1Label': 'Büro-E-Mail-Satz',
        'apps.jargon.sample1Value': 'Pursuant to our earlier communication, please be advised that we are unable to expedite your reimbursement request prior to the conclusion of the quarterly fiscal audit.',
        'apps.jargon.sample2Label': 'Formeller Hinweissatz',
        'apps.jargon.sample2Value': 'Failure to remit the requisite documentation within the stipulated timeframe may result in the temporary suspension of portal privileges.',
        'apps.poem.badge': 'Sanfter Blick',
        'apps.poem.tag': 'Stimme bewahren',
        'apps.poem.title': 'Sofort-Gedichtprüfer',
        'apps.poem.desc': 'Prüft Rechtschreibung, Grammatik und Rhythmus mit behutsamen Hinweisen, die Ihre Stimme bewahren.',
        'apps.poem.open': 'Prüfer öffnen',
        'apps.poem.modalDesc': 'Sanfte Hinweise zu Rechtschreibung, Grammatik und Fluss—ohne Ihren Stil umzuschreiben.',
        'apps.poem.label': 'Ihre Gedichtzeilen',
        'apps.poem.placeholder': 'Eine Strophe oder ein kurzes Gedicht einfügen...',
        'apps.poem.action': 'Gedicht prüfen',
        'apps.poem.sample1Label': '4-zeilige Strophe',
        'apps.poem.sample1Value': 'Morning light spills across the quiet windowsill,\nwhere two sparrows argue about crumbs.\ni forgot to recieve the note last night,\nand the wind turned three pages for me.',
        'apps.poem.sample2Label': 'Ruhiges Verspaar',
        'apps.poem.sample2Value': 'Nach dem Regen unter dem Neembaum\nhält jede Pfütze ein Stück Himmel.',
        'apps.roots.badge': '5 Sprachen',
        'apps.roots.tag': 'Herkunft & Merkhilfe',
        'apps.roots.title': 'Schnelle Wortwurzeln',
        'apps.roots.desc': 'Geben Sie ein Wort (Malayalam, Englisch, Französisch, Deutsch oder Spanisch) ein und entdecken Sie Herkunft & Merkhilfe.',
        'apps.roots.open': 'Wurzeln entdecken',
        'apps.roots.modalDesc': 'Wählen Sie ein Wort auf Malayalam, Englisch, Französisch, Deutsch oder Spanisch.',
        'apps.roots.label': 'Wort eingeben',
        'apps.roots.placeholder': 'Zum Beispiel: Coir (കയർ), Saudade, Papillon, Fernweh, Sobremesa...',
        'apps.roots.action': 'Wort erkunden',
        'apps.roots.sample1Label': 'Coir (കയർ)',
        'apps.roots.sample1Value': 'Coir (കയർ)',
        'apps.roots.sample2Label': 'Saudade',
        'apps.roots.sample2Value': 'Saudade',
        'apps.modal.trySample': 'Beispiel testen:',
        'apps.modal.copy': 'Kopieren',
        'apps.modal.copied': 'Kopiert!',
        'apps.modal.reset': 'Zurücksetzen',
        'apps.modal.closeLabel': 'Mini-App schließen',
        'apps.modal.working': 'Wird bearbeitet...',
        'apps.modal.mockBadge': 'Mock-Modus',
        'apps.modal.liveBadge': 'Live-Helfer',
        'apps.modal.errEmpty': 'Bitte geben Sie etwas ein oder wählen Sie oben ein Beispiel.',
        'apps.modal.errSpam': 'Anfrage blockiert.',
        'apps.modal.errFailed': 'Der Hilfsdienst ist gerade nicht erreichbar. Bitte versuchen Sie es gleich noch einmal.'
      },
      timeline: [
        { era: 'ca. 3200 v. Chr.', shortLabel: 'Keilschrift', glyph: '𒀀', region: 'Mesopotamien', script: 'Sumerische Keilschrift', heading: 'Keile in feuchtem Ton', summary: 'In den Kornspeichern von Uruk entstanden, entwickelte sich die Keilschrift von Zählmarken zu einer Silbenschrift für Epen wie Gilgamesch.', shift: 'Piktogramm zu Lautsilben', legacy: 'Übernommen im Akkadischen & Altpersischen' },
        { era: 'ca. 1050 v. Chr.', shortLabel: 'Phönizisch', glyph: '𐤀', region: 'Mittelmeer', script: 'Phönizisches Abjad', heading: 'Zweiundzwanzig Konsonanten über See', summary: 'Seehändler verdichteten Hunderte Zeichen zu einem kompakten Alphabet aus 22 Konsonanten.', shift: 'Silbenschrift zu Konsonantenalphabet', legacy: 'Vorfahre von Griechisch, Latein & Arabisch' },
        { era: 'ca. 800 n. Chr.', shortLabel: 'Bagdad', glyph: 'قلم', region: 'Bagdad', script: 'Arabische Kalligrafie', heading: 'Die große Übersetzungsbewegung', summary: 'Gelehrte übertrugen griechische Philosophie und Sanskrit-Wissenschaft ins Arabische und machten Kalligrafie zur Baukunst des Geistes.', shift: 'Mehrsprachige Synthese', legacy: 'Bewahrte klassische Wissenschaft & Lyrik' },
        { era: '1443 n. Chr.', shortLabel: 'Hangeul', glyph: '한', region: 'Korea', script: 'Hangeul', heading: 'Buchstaben geformt wie der Mund', summary: 'Unter König Sejong gestaltet, spiegeln Hangeul-Konsonanten die Form von Zunge, Lippen und Kehle beim Sprechen wider.', shift: 'Phonetisch-artikulatorische Schrift', legacy: 'Eines der systematischsten Schriftsysteme' },
        { era: '1450er', shortLabel: 'Buchdruck', glyph: '¶', region: 'Mainz & Europa', script: 'Bewegliche Lettern', heading: 'Vom Pergament in die Volkssprachen', summary: 'Metallene Drucklettern brachten Romane, Flugschriften und Lyrik rasch in regionale Sprachen.', shift: 'Handschrift zum standardisierten Druck', legacy: 'Prägte moderne Rechtschreibungen' },
        { era: '21. Jahrhundert', shortLabel: 'Renaissance', glyph: 'ᐁ', region: 'Global', script: 'Digitale Archive', heading: 'Lebendige Stimmen auf dem Bildschirm', summary: 'Dank Unicode und Sprachschulen erobern bedrohte und traditionelle Schriften die digitale Gegenwart zurück.', shift: 'Mündlichkeit zur digitalen Präsenz', legacy: 'Über 160 Schriften in Unicode kodiert' }
      ],
      learnCards: [
        { category: 'etymology', label: 'Etymologie', lang: 'Latein → Deutsch', term: 'Salär / Salary', origin: 'Von salarium („Salzgeld“)', teaser: 'Warum teilt sich das Monatsgehalt die Wurzel mit Tafelsalz?', detail: 'Römische Soldaten erhielten ein salarium zum Kauf von Salz—demselben Wortstamm wie Salat und Salsa.', example: 'Verwandte: sal (Spanisch), sel (Französisch), sale (Italienisch).' },
        { category: 'untranslatable', label: 'Unübersetzbar', lang: 'Portugiesisch', term: 'Saudade', origin: 'Latein solitas („Einsamkeit“)', teaser: 'Eine bittersüße Sehnsucht voller Dankbarkeit.', detail: 'Beschreibt das wehmütige Vermissen eines Menschen oder Ortes—verbunden mit der Freude, dass es geschah.', example: '„Tenho saudades dos verões antigos.“' },
        { category: 'script', label: 'Schriften', lang: 'Latein → Typografie', term: 'Et-Zeichen (&)', origin: 'Ligatur aus „et“', teaser: 'Wie zwei winzige Buchstaben zur elegantesten Ligatur wurden.', detail: 'Römische Schreiber verbanden e und t in einem Federzug; daraus wuchs das heutige &-Zeichen.', example: 'In Kursivschriften wie Baskerville sind E und T noch sichtbar.' },
        { category: 'etymology', label: 'Etymologie', lang: 'Arabisch → Deutsch', term: 'Chiffre / Ziffer', origin: 'Von ṣifr (صفر, „Null“)', teaser: 'Wie das Wort für „Nichts“ zum Geheimcode wurde.', detail: 'Die Null erschien im Mittelalter so geheimnisvoll, dass cifra zur Bezeichnung geheimer Schrift wurde.', example: 'Auch „Ziffer“ und „Zero“ stammen hierher.' },
        { category: 'untranslatable', label: 'Unübersetzbar', lang: 'Dänisch / Norwegisch', term: 'Forelsket', origin: 'Nordgermanisch', teaser: 'Das elektrische Knistern ganz am Anfang des Verliebens.', detail: 'Die schwerelose Euphorie der allerersten Tage, bevor Liebe zur Gewohnheit wird.', example: 'Anders als „elsker“ (tiefe, dauerhafte Liebe).' },
        { category: 'script', label: 'Schriften', lang: 'Griechische Epigrafik', term: 'Bustrophedon', origin: '„Wie der Ochse wendet“', teaser: 'Inschriften, die in jeder zweiten Zeile die Richtung umkehren.', detail: 'Zeile eins lief links-nach-rechts, Zeile zwei rechts-nach-links—wie beim Pflügen eines Feldes.', example: 'Auch die Buchstaben spiegelten sich bei jeder Wendung.' }
      ],
      books: [
        { id: 'book-1', title: 'Empires of the Word', author: 'Nicholas Ostler', category: 'History', catLabel: 'Geschichte', year: '2005', color: '#14532D', coverUrl: '', review: 'Eine große Sprachgeschichte darüber, warum manche Sprachen Kontinente erobern und andere still vergehen.' },
        { id: 'book-2', title: 'Devotions', author: 'Mary Oliver', category: 'Poetry', catLabel: 'Lyrik', year: '2017', color: '#C62828', coverUrl: '', review: 'Klare Gedichte über Flüsse, Reiher und stille Aufmerksamkeit—Beweis, dass schlichte Worte leuchten.' },
        { id: 'book-3', title: 'Die unsichtbaren Städte', author: 'Italo Calvino', category: 'Fiction', catLabel: 'Belletristik', year: '1972', color: '#1E40AF', coverUrl: '', review: 'Marco Polo beschreibt Kublai Khan fünfundfünfzig erdachte Städte in poetischer Prosa.' },
        { id: 'book-4', title: 'Im Spiegel der Sprache', author: 'Guy Deutscher', category: 'Linguistics', catLabel: 'Linguistik', year: '2010', color: '#7C4A1E', coverUrl: '', review: 'Wie Wörter für Farben und Raum unsere Wahrnehmung der Wirklichkeit fein einfärben.' },
        { id: 'book-5', title: 'Die Konferenz der Vögel', author: 'Fariduddin Attar', category: 'Poetry', catLabel: 'Lyrik', year: '1177', color: '#9A4816', coverUrl: '', review: 'Ein persisches Versepos über dreißig Vögel auf der Suche nach ihrem wahren König.' },
        { id: 'book-6', title: 'Der Name der Rose', author: 'Umberto Eco', category: 'Fiction', catLabel: 'Belletristik', year: '1980', color: '#2B1D0E', coverUrl: '', review: 'Ein mittelalterlicher Klosterkrimi rund um eine labyrinthartige Bibliothek und verbotene Bücher.' }
      ],
      starterPoems: [
        { id: 'seed-1', title: 'Wörterbuch des Regens', author: 'Clara Lindqvist', language: 'Deutsch', body: 'Jedes Dach übersetzt den Sturm anders—\nBlech streitet in schnellem Stakkato,\nReet trinkt den Rhythmus schweigend,\nund Stein behält nur kalte Interpunktion.', approved: true, featured: true },
        { id: 'seed-2', title: 'Papierlaternen in der Dämmerung', author: 'Haruki Sato', language: 'Japanisch (Übers.)', body: 'Zwischen zwei Zedern-Gassen\ntrocknet die Tinte im Oktober langsamer;\nein einziger Pinselstrich hält den Fluss,\nlange nachdem der Fährmann heimkehrt.', approved: true, featured: false },
        { id: 'seed-3', title: 'Tee & Randnotizen', author: 'Nadia Qureshi', language: 'Urdu / Deutsch', body: 'Kardamomduft steigt über Seite zweiundvierzig,\nwo jemand 1998 eine Zeile unterstrich.\nZwei Fremde teilen denselben Absatz,\ngetrennt nur von achtundzwanzig Wintern.', approved: true, featured: false },
        { id: 'seed-4', title: 'Der vergessene Konsonant', author: 'Mateo Alvarez', language: 'Español', body: 'En la esquina de una vieja biblioteca\nduerme una letra que nadie pronuncia;\nguarda el peso exacto de una promesa\nhecha en voz baja.', approved: true, featured: false }
      ],
      thoughts: [
        {
          id: 'th-1',
          type: 'lead',
          tag: 'Leitessay',
          readTime: '4 Min. Lesezeit',
          title: 'Über das unübersetzbare Summen der Interpunktion',
          excerpt: 'Noch bevor sich die Syntax wandelt, verraten Satzzeichen, wie eine Kultur atmet—vom umgekehrten spanischen Fragezeichen bis zum Sanskrit-Danda.',
          extra1: 'Als griechische Schreiber ohne Wortabstände schrieben, war Lesen ein lautes Entdecken von Atemzügen und Gedanken.',
          extra2: 'Jedes Komma und jeder Gedankenstrich ist eine kleine Partitur für Stille. Langsam lesen heißt, diese Pausen zu ehren.',
          byline: 'Von Elena Vance · Ausgabe 14'
        },
        {
          id: 'th-2',
          type: 'quote',
          tag: 'Feldnotiz',
          readTime: '',
          title: '',
          excerpt: '„Eine zweite Sprache zu lernen bedeutet, eine zweite Seele zu gewinnen, nicht nur ein zweites Wörterbuch.“',
          extra1: 'Grammatik trägt stets auch Temperament und Weltgefühl in sich.',
          extra2: '',
          byline: ''
        },
        {
          id: 'th-3',
          type: 'note',
          tag: 'Reflexion',
          readTime: '2 Min. Lesezeit',
          title: 'Warum wir noch mit Bleistift unterstreichen',
          excerpt: 'Eine Klammer am Rand eines Taschenbuchs ist ein datierter Brief an Ihr zukünftiges Ich—ein Beweis dafür, dass Sie dort innehielten.',
          extra1: '',
          extra2: '',
          byline: 'Von Tariq Al-Mansoor'
        },
        {
          id: 'th-4',
          type: 'note',
          tag: 'Übersetzung',
          readTime: '3 Min. Lesezeit',
          title: 'Schnee & Erinnerung übersetzen',
          excerpt: 'Die Kunst des Übersetzens liegt nicht in wörtlicher Gleichheit, sondern darin, die emotionale Temperatur einer Strophe neu zu entfachen.',
          extra1: '',
          extra2: '',
          byline: 'Von Mei-Ling Zhou'
        }
      ],
      quiz: [
        { question: 'Welche antike Schrift entstand ursprünglich für Getreideabrechnungen auf Tontafeln?', options: ['Sumerische Keilschrift', 'Koreanisches Hangeul', 'Kyrillisch', 'Runen'], correct: 0, explanation: 'Frühe Keilschrifttafeln aus Uruk (ca. 3200 v. Chr.) waren Tempelbelege für Gerste und Schafe.' },
        { question: 'Was bedeutete das englische Wort „clue“ ursprünglich?', options: ['Ein Messingkompass', 'Ein Garnknäuel', 'Ein Kerzendocht', 'Ein Wachssiegel'], correct: 1, explanation: 'Altenglisch „clewe“ bezeichnete ein Fadenknäuel—wie Ariadnes Faden im Labyrinth.' },
        { question: 'Welche Schrift von 1443 bildet bei Konsonanten die Form des sprechenden Mundes ab?', options: ['Georgisch', 'Armenisch', 'Koreanisches Hangeul', 'Devanagari'], correct: 2, explanation: 'König Sejongs Gelehrte gestalteten Hangeul-Konsonanten nach Zunge, Zähnen und Kehle.' },
        { question: 'Wer schrieb: „Ich habe mir das Paradies immer als eine Art Bibliothek vorgestellt“?', options: ['Jorge Luis Borges', 'Virginia Woolf', 'Gabriel García Márquez', 'Octavio Paz'], correct: 0, explanation: 'Der argentinische Autor Jorge Luis Borges prägte diese berühmte Zeile.' },
        { question: 'Was beschreibt der japanische Begriff „Tsundoku“?', options: ['Unter Bäumen lesen', 'Bücher kaufen und ungelesen stapeln', 'Buchrücken reparieren', 'Gedichte auswendig lernen'], correct: 1, explanation: 'Die liebevolle Angewohnheit, neue Bücher aufzustapeln, bevor man sie liest.' }
      ],
      pairings: [
        { quote: '„Kein Schiff trägt uns so weit in ferne Länder wie ein Buch.“', author: 'Emily Dickinson', book: 'Der Schatten des Windes · Carlos Ruiz Zafón' },
        { quote: '„Worte sind die mächtigste Arznei der Menschheit.“', author: 'Rudyard Kipling', book: 'Die Sammlerin der verlorenen Wörter · Pip Williams' },
        { quote: '„Ein Raum ohne Bücher ist wie ein Körper ohne Seele.“', author: 'Marcus Tullius Cicero', book: 'Die Bibliothek von Los Angeles · Susan Orlean' },
        { quote: '„Poesie entsteht, wenn ein Gefühl seinen Gedanken und der Gedanke Worte findet.“', author: 'Robert Frost', book: 'Bluets · Maggie Nelson' },
        { quote: '„Nicht alle, die wandern, sind verloren.“', author: 'J.R.R. Tolkien', book: 'Fiktionen · Jorge Luis Borges' },
        { quote: '„Jede Sprache ist ein eigenes Fenster zur Welt.“', author: 'Frank Smith', book: 'Die unsichtbaren Städte · Italo Calvino' }
      ],
      plates: [
        { id: 'photo-de-1', title: 'Der stille Lesebogen', location: 'Studienraum Alexandria', tag: 'Architektur', desc: 'Warmes Nachmittagslicht fällt durch hohe Bibliotheksbögen auf gestapelte Folianten.', wide: true, imageUrl: '' },
        { id: 'photo-de-2', title: 'Tuschstein & Rohrfeder', location: 'Kalligrafie-Pult', tag: 'Handwerk', desc: 'Handgeschnittene Bambusfeder neben einem Schiefer-Tintenfass.', wide: false, imageUrl: '' },
        { id: 'photo-de-3', title: 'Bewegliche Bleilettern', location: 'Mainzer Druckerei', tag: 'Typografie', desc: 'Buchdrucklettern im Setzkasten, bereit für frische Druckerschwärze.', wide: false, imageUrl: '' },
        { id: 'photo-de-4', title: 'Buchladen im Regen von Kyoto', location: 'Teramachi-Straße', tag: 'Kultur', desc: 'Warme Papierlaternen erhellen Zedernregale an einem stillen Abend.', wide: true, imageUrl: '' },
        { id: 'photo-de-5', title: 'Sonnenlicht, Buch & Kaffee', location: 'Morgentisch', tag: 'Ritual', desc: 'Eine aufgeschlagene Gedichtsammlung mit Bleistiftnotizen neben einer Steinguttasse.', wide: true, imageUrl: '' },
        { id: 'photo-de-6', title: 'Ägäische Steininschrift', location: 'Epigrafik-Saal', tag: 'Geschichte', desc: 'Gemeißelte klassische Majuskeln im schrägen Licht auf Kalkstein.', wide: false, imageUrl: '' }
      ]
    },

    en: {
      ui: {
        'a11y.skip': 'Skip to content',
        'a11y.langLabel': 'Select language',
        'brand.name': 'MaFolio',
        'brand.sub': 'Language & Letters',
        'nav.histories': 'Histories',
        'nav.learn': 'Learn',
        'nav.poems': 'Poems',
        'nav.books': 'Books',
        'nav.thoughts': 'Thoughts',
        'nav.library': 'Library',
        'nav.photos': 'Photos',
        'nav.apps': 'Apps',
        'theme.orange': 'Orange',
        'theme.green': 'Forest',
        'theme.cream': 'Cream',
        'theme.mint': 'Mint',
        'hero.eyebrow': 'Malayalam · Multilingual Platform',
        'hero.eyebrowSub': 'Learning & Literature',
        'hero.title': 'Where living tongues, old scripts, and quiet verses meet.',
        'hero.tagline': 'An editorial sanctuary for linguistic histories, slow reading, etymological curiosity, and original poetry gathered from every corner of the world.',
        'hero.ctaHistories': 'Explore Histories',
        'hero.ctaPoem': 'Submit a Poem',
        'hero.ctaLearn': 'Etymology Lab',
        'hero.ctaBooks': 'Reading Corner',
        'hero.ctaQuiz': 'Literary Quiz',
        'hero.ctaApps': 'Apps & Tools',
        'hero.wordTag': 'Lexicon Pick',
        'hero.wordLang': 'Japanese · 日本語',
        'hero.wordSpotlight': 'Komorebi',
        'hero.wordPhonetic': '/ko.mo.ɾe.bi/ · 木漏れ日',
        'hero.wordMeaning': 'Sunlight filtering softly through the leaves of trees—an interplay of shadow and warmth captured in a single noun.',
        'hero.quoteTag': 'Margin Note',
        'hero.quoteCount': '42 Curated Entries',
        'hero.quoteText': '“A language is a city to the building of which every human being brought a stone.”',
        'hero.quoteAuthor': '— Ralph Waldo Emerson',
        'histories.kicker': '01 · Linguistic Lineage',
        'histories.title': 'Histories of Script & Speech',
        'histories.intro': 'Trace how clay impressions, Phoenician trade routes, and movable type reshaped human memory.',
        'histories.shiftLabel': 'Key Shift',
        'histories.legacyLabel': 'Legacy',
        'histories.prev': '← Previous Era',
        'histories.next': 'Next Era →',
        'learn.kicker': '02 · Language Atelier',
        'learn.title': 'Learning Hub & Etymology',
        'filter.all': 'All',
        'learn.filterEtymology': 'Etymology',
        'learn.filterUntranslatable': 'Untranslatable',
        'learn.filterScript': 'Scripts',
        'learn.reveal': 'Reveal story ↓',
        'learn.hide': 'Hide note ↑',
        'books.kicker': '03 · Curated Shelves',
        'books.title': 'Books & Reading Corner',
        'books.catHistory': 'History',
        'books.catPoetry': 'Poetry',
        'books.catFiction': 'Fiction',
        'books.catLinguistics': 'Linguistics',
        'books.save': '+ Save to List',
        'books.saved': '✓ On Reading List',
        'poems.kicker': '04 · Open Reading Wall',
        'poems.title': 'Poems & Reader Submissions',
        'poems.intro': 'Read verses from our anthology or pin your own poem to the reading wall. Submissions are saved locally in your browser.',
        'poems.formTitle': 'Submit a Poem',
        'poems.formSub': 'Share original lines in any language or translation.',
        'poems.labelTitle': 'Poem Title',
        'poems.phTitle': 'e.g., Rain Over the Courtyard',
        'poems.labelAuthor': 'Author',
        'poems.phAuthor': 'Your name or pen name',
        'poems.labelLanguage': 'Language',
        'poems.phLanguage': 'e.g., Malayalam, English, French',
        'poems.labelBody': 'Poem Body',
        'poems.phBody': 'Write your stanzas here...',
        'poems.submitBtn': 'Publish to Reading Wall',
        'poems.wallHint': 'Serif Edition · Persisted Locally',
        'poems.readerBadge': 'Reader Submission',
        'poems.featuredBadge': '★ Featured',
        'poems.hiddenBadge': 'Hidden',
        'poems.removeBtn': 'Remove',
        'poems.countWord': 'poems',
        'poems.errTitle': 'Please enter a poem title (at least 2 characters).',
        'poems.errAuthor': 'Please enter an author or pen name.',
        'poems.errLanguage': 'Please specify the language.',
        'poems.errBody': 'Please write at least 10 characters for your poem.',
        'poems.successMsg': 'Your poem has been pinned to the reading wall.',
        'thoughts.kicker': '05 · Marginalia & Essays',
        'thoughts.title': 'Thoughts & Reflections',
        'thoughts.intro': 'Short dispatches on translation, slow attention, and the music of punctuation.',
        'thoughts.readMore': 'Read full note ↓',
        'thoughts.readLess': 'Collapse note ↑',
        'library.kicker': '06 · Parlor & Play',
        'library.title': 'Library Entertainment',
        'library.intro': 'Test your ear for etymology and world literature, or spin the serendipity desk for your next quote and read.',
        'library.quizTag': 'Literary & Etymology Quiz',
        'library.quizReset': 'Restart Quiz',
        'library.quizNext': 'Next Question →',
        'library.quizFinish': 'Finish Quiz',
        'library.scorePrefix': 'Score:',
        'library.questionWord': 'Question',
        'library.quizDoneTitle': 'Quiz Complete',
        'library.quizDoneScore': 'You scored {score} out of {total}!',
        'library.quizHigh': 'A true philologist—your ear for scripts and stories is sharp.',
        'library.quizLow': 'Curiosity is half the journey. Click Restart Quiz to play again.',
        'library.correctPrefix': 'Correct —',
        'library.wrongPrefix': 'Not quite —',
        'library.genTag': 'Serendipity Desk',
        'library.genMeta': 'Curated Archive',
        'library.genTitle': 'Draw a Book & Quote',
        'library.genSub': 'Unsure what to open tonight? Draw a literary pairing from the reading room.',
        'library.pairedLabel': 'Paired Read:',
        'library.genBtn': '✦ Draw Another Pairing',
        'photos.kicker': '07 · Visual Archive',
        'photos.title': 'Cultural & Literary Gallery',
        'photos.intro': 'Visual studies of reading rooms, movable type, inkstones, and quiet libraries. Click any frame to inspect.',
        'photos.prev': '← Prev',
        'photos.next': 'Next →',
        'footer.name': 'MaFolio — Literary, Language & Culture Hub',
        'footer.note': 'Available in Malayalam, Hindi, German, English & French.',
        'footer.top': 'Back to top ↑',
        'apps.kicker': '08 · Everyday Helpers',
        'apps.title': 'Mini Language Apps',
        'apps.intro': 'Three quick, friendly writing helpers you can try right here—turn stiff text into plain English, gently polish a poem, or explore where a word comes from.',
        'apps.jargon.badge': 'Everyday English',
        'apps.jargon.tag': 'Rewrite + 3 Bullets',
        'apps.jargon.title': 'Jargon Translator',
        'apps.jargon.desc': 'Turn complicated or stiff text into warm, friendly everyday English + a 3-bullet summary.',
        'apps.jargon.open': 'Open Translator',
        'apps.jargon.modalDesc': 'Paste stiff, formal, or confusing wording to get a warm everyday rewrite and a 3-bullet summary.',
        'apps.jargon.label': 'Text to simplify',
        'apps.jargon.placeholder': 'Paste a formal email, policy note, or complicated sentence here...',
        'apps.jargon.action': 'Simplify Text',
        'apps.jargon.sample1Label': 'Corporate email sentence',
        'apps.jargon.sample1Value': 'Pursuant to our earlier communication, please be advised that we are unable to expedite your reimbursement request prior to the conclusion of the quarterly fiscal audit.',
        'apps.jargon.sample2Label': 'Formal policy sentence',
        'apps.jargon.sample2Value': 'Failure to remit the requisite documentation within the stipulated timeframe may result in the temporary suspension of portal privileges.',
        'apps.poem.badge': 'Gentle Editor',
        'apps.poem.tag': 'Keep Your Voice',
        'apps.poem.title': 'Instant Poem Validator',
        'apps.poem.desc': "Check a poem's grammar, spelling, and flow with gentle suggestions that keep the writer's voice.",
        'apps.poem.open': 'Open Checker',
        'apps.poem.modalDesc': 'Check spelling, grammar, and natural line flow with kind suggestions that protect your voice.',
        'apps.poem.label': 'Your poem lines',
        'apps.poem.placeholder': 'Paste a stanza or full poem here...',
        'apps.poem.action': 'Check Poem',
        'apps.poem.sample1Label': '4-line English stanza',
        'apps.poem.sample1Value': 'Morning light spills across the quiet windowsill,\nwhere two sparrows argue about crumbs.\ni forgot to recieve the note last night,\nand the wind turned three pages for me.',
        'apps.poem.sample2Label': 'Reflective couplet',
        'apps.poem.sample2Value': 'Beneath the neem tree after rain,\nthe puddles hold a quiet piece of sky.',
        'apps.roots.badge': '5 Languages',
        'apps.roots.tag': 'Origin & Memory Tip',
        'apps.roots.title': 'Quick Word Roots',
        'apps.roots.desc': 'Enter any word (Malayalam, English, French, German, or Spanish) to see its origin and a simple memory tip.',
        'apps.roots.open': 'Explore Roots',
        'apps.roots.modalDesc': 'Enter any word in Malayalam, English, French, German, or Spanish to see its origin and a simple memory tip.',
        'apps.roots.label': 'Enter a word',
        'apps.roots.placeholder': 'Try Coir (കയർ), Saudade, Papillon, Fernweh, or Sobremesa...',
        'apps.roots.action': 'Explore Word',
        'apps.roots.sample1Label': 'Coir (കയർ)',
        'apps.roots.sample1Value': 'Coir (കയർ)',
        'apps.roots.sample2Label': 'Saudade',
        'apps.roots.sample2Value': 'Saudade',
        'apps.modal.trySample': 'Try a sample:',
        'apps.modal.copy': 'Copy',
        'apps.modal.copied': 'Copied!',
        'apps.modal.reset': 'Reset',
        'apps.modal.closeLabel': 'Close Mini App',
        'apps.modal.working': 'Working...',
        'apps.modal.mockBadge': 'Mock Mode',
        'apps.modal.liveBadge': 'Live Helper',
        'apps.modal.errEmpty': 'Please type something or click a sample chip above first.',
        'apps.modal.errSpam': 'Submission blocked.',
        'apps.modal.errFailed': 'Could not reach the helper service. Try again in a moment.'
      },
      timeline: [
        { era: 'c. 3200 BCE', shortLabel: 'Cuneiform', glyph: '𒀀', region: 'Mesopotamia', script: 'Sumerian Cuneiform', heading: 'Wedge Marks on Wet Clay', summary: 'Born in the temple granaries of Uruk, reed styluses pressed wedge-shaped marks into damp clay—gradually evolving into syllables capable of recording epics like Gilgamesh.', shift: 'Pictogram to Phonetic Syllabary', legacy: 'Adapted across Akkadian, Hittite & Old Persian' },
        { era: 'c. 1050 BCE', shortLabel: 'Phoenician', glyph: '𐤀', region: 'Levant & Mediterranean', script: 'Phoenician Abjad', heading: 'Twenty-Two Consonants Across the Sea', summary: 'Maritime merchants streamlined hundreds of complex signs into a compact 22-letter consonantal alphabet portable enough to learn at sea.', shift: 'Syllabary to Consonantal Alphabet', legacy: 'Ancestor of Greek, Latin, Arabic & Hebrew scripts' },
        { era: 'c. 800 CE', shortLabel: 'Bayt al-Hikma', glyph: 'قلم', region: 'Baghdad', script: 'Classical Arabic Calligraphy', heading: 'The Great Translation Movement', summary: 'Scholars rendered Greek philosophy and Sanskrit astronomy into rhythmic Arabic prose—turning calligraphy into an architecture of thought.', shift: 'Multilingual Synthesis & Diacritics', legacy: 'Preserved & expanded classical science and poetry' },
        { era: '1443 CE', shortLabel: 'Hangul', glyph: '한', region: 'Joseon Korea', script: 'Hunminjeongeum (Hangul)', heading: 'Letters Shaped Like the Speaking Mouth', summary: 'Commissioned by King Sejong so everyday citizens could read with ease, Hangul consonant shapes mirror the tongue, lips, and throat.', shift: 'Featural Phonetic Script Design', legacy: 'One of the most systematic writing systems' },
        { era: '1450s CE', shortLabel: 'Movable Type', glyph: '¶', region: 'Mainz & Europe', script: 'Vernacular Print', heading: 'From Parchment to Local Tongues', summary: 'Metal-cast presses accelerated standardized spelling and carried novels, pamphlets, and lyric verse into regional vernaculars.', shift: 'Manuscripts to Standardized Print', legacy: 'Crystallized modern orthographies' },
        { era: '21st Century', shortLabel: 'Revitalization', glyph: 'ᐁ', region: 'Global', script: 'Digital Indigenous Archives', heading: 'Living Voices Reclaiming the Screen', summary: 'From language immersion nests to Unicode encoding, communities worldwide are ensuring historic and indigenous languages thrive digitally.', shift: 'Oral Preservation to Digital Fluency', legacy: 'Over 160 scripts encoded in modern typography' }
      ],
      learnCards: [
        { category: 'etymology', label: 'Etymology', lang: 'Latin → English', term: 'Salary', origin: 'From salarium (“salt money”)', teaser: 'Why does your monthly paycheck share a root with table salt and salad?', detail: 'Roman soldiers received an allowance—salarium—linked to purchasing salt, a vital preservative.', example: 'Cognates: sal (Spanish), sel (French), sale (Italian).' },
        { category: 'untranslatable', label: 'Untranslatable', lang: 'Portuguese', term: 'Saudade', origin: 'From Latin solitas (“solitude”)', teaser: 'A bittersweet longing that feels both heavy and comforting.', detail: 'Names the melancholic nostalgia for someone or a moment that may never return—paired with gratitude it existed.', example: '“Tenho saudades dos verões antigos.”' },
        { category: 'script', label: 'Scripts', lang: 'Greek → Typography', term: 'Ampersand (&)', origin: 'Ligature of Latin “et”', teaser: 'How two tiny Latin letters fused into our most elegant punctuation glyph.', detail: 'Roman scribes wrote e and t in one flourish; “and, per se, and” later slurred into “ampersand”.', example: 'Spot the hidden E + T in italic Baskerville &.' },
        { category: 'etymology', label: 'Etymology', lang: 'Arabic → English', term: 'Cipher', origin: 'From ṣifr (صفر, “zero”)', teaser: 'How the Arabic word for nothing came to mean secret code.', detail: 'Medieval Europeans found zero mysterious, calling it cifra—which shifted to mean secret writing.', example: 'Also gave English the word “zero”.' },
        { category: 'untranslatable', label: 'Untranslatable', lang: 'Danish & Norwegian', term: 'Forelsket', origin: 'North Germanic', teaser: 'The electric hush right at the beginning of falling in love.', detail: 'Describes the weightless euphoria of realizing someone occupies every corner of your attention.', example: 'Distinct from “elsker” (enduring love).' },
        { category: 'script', label: 'Scripts', lang: 'Greek Epigraphy', term: 'Boustrophedon', origin: '“As the ox turns”', teaser: 'Stone inscriptions that reversed direction on every alternate line.', detail: 'Line one ran left-to-right, line two right-to-left, mirroring letters at each turn.', example: 'Saved readers’ eyes on wide stone walls.' }
      ],
      books: [
        { id: 'book-1', title: 'Empires of the Word', author: 'Nicholas Ostler', category: 'History', catLabel: 'History', year: '2005', color: '#14532D', coverUrl: '', review: 'A sweeping linguistic history showing why some languages conquer continents while others vanish silently.' },
        { id: 'book-2', title: 'Devotions', author: 'Mary Oliver', category: 'Poetry', catLabel: 'Poetry', year: '2017', color: '#C62828', coverUrl: '', review: 'Clear-eyed meditations on rivers, herons, and paying fierce attention—plain speech shimmering like prayer.' },
        { id: 'book-3', title: 'Invisible Cities', author: 'Italo Calvino', category: 'Fiction', catLabel: 'Fiction', year: '1972', color: '#1E40AF', coverUrl: '', review: 'Marco Polo describes fifty-five imaginary cities to Kublai Khan in prose as architectural as poetry.' },
        { id: 'book-4', title: 'Through the Language Glass', author: 'Guy Deutscher', category: 'Linguistics', catLabel: 'Linguistics', year: '2010', color: '#7C4A1E', coverUrl: '', review: 'A witty investigation into whether words for color and space quietly tint how we perceive reality.' },
        { id: 'book-5', title: 'The Conference of the Birds', author: 'Farid ud-Din Attar', category: 'Poetry', catLabel: 'Poetry', year: '1177', color: '#9A4816', coverUrl: '', review: 'A classic Persian allegory in shimmering couplets where thirty birds cross seven valleys.' },
        { id: 'book-6', title: 'The Name of the Rose', author: 'Umberto Eco', category: 'Fiction', catLabel: 'Fiction', year: '1980', color: '#2B1D0E', coverUrl: '', review: 'A medieval monastic mystery woven around a labyrinthine library and lost manuscripts.' }
      ],
      starterPoems: [
        { id: 'seed-1', title: 'The Dictionary of Rain', author: 'Clara Lindqvist', language: 'English', body: 'Every roof translates the storm differently—\ntin argues in quick staccato,\nthatch drinks the cadence silently,\nand stone keeps only the cold punctuation.', approved: true, featured: true },
        { id: 'seed-2', title: 'Paper Lanterns at Dusk', author: 'Haruki Sato', language: 'English (from Japanese)', body: 'Between two alleyways of cedar,\nthe ink dries slower in October;\na single brushstroke holds the river\nlong after the ferryman goes home.', approved: true, featured: false },
        { id: 'seed-3', title: 'Chai & Marginalia', author: 'Nadia Qureshi', language: 'Urdu / English', body: 'Cardamom steam curls over page forty-two,\nwhere someone underlined a line in 1998.\nTwo strangers share the same paragraph,\nseparated only by twenty-eight winters.', approved: true, featured: false },
        { id: 'seed-4', title: 'The Forgotten Consonant', author: 'Mateo Alvarez', language: 'Spanish', body: 'En la esquina de una vieja biblioteca\nduerme una letra que nadie pronuncia;\nguarda el peso exacto de una promesa\nhecha en voz baja.', approved: true, featured: false }
      ],
      thoughts: [
        {
          id: 'th-1',
          type: 'lead',
          tag: 'Lead Essay',
          readTime: '4 min read',
          title: 'On the Untranslatable Hum of Punctuation',
          excerpt: 'Long before spoken syntax changes, punctuation betrays how a culture breathes on the page—from the Spanish inverted question mark to the classical Sanskrit danda.',
          extra1: 'When early Greek scribes wrote without spaces between words, reading was vocal and communal—you had to sound syllables aloud to find where thoughts ended.',
          extra2: 'Every comma, em-dash, and colon we leave behind today is a tiny choreographic instruction for silence. To read slowly is simply to honor those rests.',
          byline: 'By Elena Vance · Issue 14'
        },
        {
          id: 'th-2',
          type: 'quote',
          tag: 'Field Note',
          readTime: '',
          title: '',
          excerpt: '“To learn a second language is to acquire a second soul, not merely a second dictionary.”',
          extra1: 'A gentle reminder that grammar carries temperament as well as structure.',
          extra2: '',
          byline: ''
        },
        {
          id: 'th-3',
          type: 'note',
          tag: 'Reflection',
          readTime: '2 min read',
          title: 'Why We Still Underline in Pencil',
          excerpt: 'A bracket in the margin of a paperback is a dated letter addressed to your future self—proof that you once paused at that exact line.',
          extra1: '',
          extra2: '',
          byline: 'By Tariq Al-Mansoor'
        },
        {
          id: 'th-4',
          type: 'note',
          tag: 'Translation',
          readTime: '3 min read',
          title: 'Translating Snow & Memory',
          excerpt: 'The art of translation lies not in literal equivalence, but in recreating the emotional temperature of the original stanza.',
          extra1: '',
          extra2: '',
          byline: 'By Mei-Ling Zhou'
        }
      ],
      quiz: [
        { question: 'Which ancient writing system began as temple grain and livestock tallies on clay?', options: ['Sumerian Cuneiform', 'Korean Hangul', 'Cyrillic', 'Runic Futhark'], correct: 0, explanation: 'Early cuneiform tablets from Uruk (c. 3200 BCE) recorded barley, beer, and sheep.' },
        { question: 'The English word “clue” originally referred to what physical object?', options: ['A brass compass', 'A ball of yarn or thread', 'A candle wick', 'A wax seal'], correct: 1, explanation: 'From Old English “clewe” (a ball of thread)—like Ariadne’s thread in the Labyrinth.' },
        { question: 'Which 1443 script shaped its consonants to mirror the human mouth?', options: ['Georgian Mkhedruli', 'Armenian', 'Korean Hangul', 'Devanagari'], correct: 2, explanation: 'King Sejong’s scholars modeled Hangul consonants on tongue, teeth, and throat shapes.' },
        { question: 'Who wrote: “I have always imagined that Paradise will be a kind of library”?', options: ['Jorge Luis Borges', 'Virginia Woolf', 'Gabriel García Márquez', 'Octavio Paz'], correct: 0, explanation: 'Argentine writer and National Library director Jorge Luis Borges wrote this line.' },
        { question: 'What does the Japanese term “Tsundoku” playfully describe?', options: ['Reading outdoors under trees', 'Buying books and letting them pile up unread', 'Repairing spines with gold', 'Memorizing poetry'], correct: 1, explanation: 'Tsundoku describes the beloved habit of piling up unread books.' }
      ],
      pairings: [
        { quote: '“There is no frigate like a book to take us lands away.”', author: 'Emily Dickinson', book: 'The Shadow of the Wind · Carlos Ruiz Zafón' },
        { quote: '“Words are, of course, the most powerful drug used by mankind.”', author: 'Rudyard Kipling', book: 'The Dictionary of Lost Words · Pip Williams' },
        { quote: '“A room without books is like a body without a soul.”', author: 'Marcus Tullius Cicero', book: 'The Library Book · Susan Orlean' },
        { quote: '“Poetry is when an emotion has found its thought and the thought has found words.”', author: 'Robert Frost', book: 'Bluets · Maggie Nelson' },
        { quote: '“Not all those who wander are lost.”', author: 'J.R.R. Tolkien', book: 'Ficciones · Jorge Luis Borges' },
        { quote: '“Every language is a window onto life.”', author: 'Frank Smith', book: 'Invisible Cities · Italo Calvino' }
      ],
      plates: [
        { id: 'photo-en-1', title: 'The Quiet Reading Arch', location: 'Alexandria Study', tag: 'Architecture', desc: 'Warm afternoon light crossing tall arched library alcoves and stacked book shelves.', wide: true, imageUrl: '' },
        { id: 'photo-en-2', title: 'Inkstone & Reed Nib', location: 'Calligraphy Desk', tag: 'Craft', desc: 'Hand-cut bamboo reed pen resting beside a slate inkwell on raw cotton paper.', wide: false, imageUrl: '' },
        { id: 'photo-en-3', title: 'Movable Metal Type', location: 'Mainz Pressroom', tag: 'Typography', desc: 'Lead letterpress blocks arranged in an editorial tray waiting for warm ink.', wide: false, imageUrl: '' },
        { id: 'photo-en-4', title: 'Kyoto Rainy Bookshop', location: 'Teramachi Street', tag: 'Culture', desc: 'Warm paper lanterns illuminating cedar bookshelves on a quiet evening.', wide: true, imageUrl: '' },
        { id: 'photo-en-5', title: 'Sunlit Pages & Coffee', location: 'Morning Desk', tag: 'Ritual', desc: 'An open anthology marked with pencil brackets beside a warm stoneware cup.', wide: true, imageUrl: '' },
        { id: 'photo-en-6', title: 'Aegean Stone Inscription', location: 'Epigraphy Room', tag: 'History', desc: 'Chiseled classical capitals catching oblique shadow along limestone grain.', wide: false, imageUrl: '' }
      ]
    },

    fr: {
      ui: {
        'a11y.skip': 'Aller au contenu',
        'a11y.langLabel': 'Choisir la langue',
        'brand.name': 'MaFolio',
        'brand.sub': 'Langues & Lettres',
        'nav.histories': 'Histoires',
        'nav.learn': 'Apprendre',
        'nav.poems': 'Poèmes',
        'nav.books': 'Livres',
        'nav.thoughts': 'Essais',
        'nav.library': 'Bibliothèque',
        'nav.photos': 'Galerie',
        'nav.apps': 'Applis',
        'theme.orange': 'Orange',
        'theme.green': 'Forêt',
        'theme.cream': 'Crème',
        'theme.mint': 'Menthe',
        'hero.eyebrow': 'Malayalam · Plateforme multilingue',
        'hero.eyebrowSub': 'Apprentissage & Littérature',
        'hero.title': 'Là où les langues vivantes, les écritures anciennes et les vers calmes se rencontrent.',
        'hero.tagline': 'Un sanctuaire éditorial dédié à l’histoire des langues, à la lecture lente, à l’étymologie et à la poésie du monde entier.',
        'hero.ctaHistories': 'Explorer l’histoire',
        'hero.ctaPoem': 'Soumettre un poème',
        'hero.ctaLearn': 'Atelier d’étymologie',
        'hero.ctaBooks': 'Coin lecture',
        'hero.ctaQuiz': 'Quiz littéraire',
        'hero.ctaApps': 'Mini-applis',
        'hero.wordTag': 'Mot du jour',
        'hero.wordLang': 'Japonais · 日本語',
        'hero.wordSpotlight': 'Komorebi',
        'hero.wordPhonetic': '/ko.mo.ɾe.bi/ · 木漏れ日',
        'hero.wordMeaning': 'La lumière du soleil filtrant doucement à travers les feuilles—un jeu d’ombre et de chaleur en un seul mot.',
        'hero.quoteTag': 'Note en marge',
        'hero.quoteCount': '42 entrées choisies',
        'hero.quoteText': '« Une langue est une cité à la construction de laquelle chaque être humain a apporté une pierre. »',
        'hero.quoteAuthor': '— Ralph Waldo Emerson',
        'histories.kicker': '01 · Lignée linguistique',
        'histories.title': 'Histoires de l’écrit & de la parole',
        'histories.intro': 'Découvrez comment l’argile, les routes phéniciennes et l’imprimerie ont façonné la mémoire humaine.',
        'histories.shiftLabel': 'Tournant clé',
        'histories.legacyLabel': 'Héritage',
        'histories.prev': '← Époque précédente',
        'histories.next': 'Époque suivante →',
        'learn.kicker': '02 · Atelier des langues',
        'learn.title': 'Apprentissage & Étymologie',
        'filter.all': 'Tout',
        'learn.filterEtymology': 'Étymologie',
        'learn.filterUntranslatable': 'Intraduisible',
        'learn.filterScript': 'Écritures',
        'learn.reveal': 'Révler l’histoire ↓',
        'learn.hide': 'Masquer ↑',
        'books.kicker': '03 · Rayons choisis',
        'books.title': 'Livres & Coin lecture',
        'books.catHistory': 'Histoire',
        'books.catPoetry': 'Poésie',
        'books.catFiction': 'Fiction',
        'books.catLinguistics': 'Linguistique',
        'books.save': '+ Ajouter à ma liste',
        'books.saved': '✓ Dans ma liste',
        'poems.kicker': '04 · Mur poétique ouvert',
        'poems.title': 'Poèmes & Contributions',
        'poems.intro': 'Lisez les poèmes de notre anthologie ou épinglez le vôtre sur le mur (sauvegardé localement dans votre navigateur).',
        'poems.formTitle': 'Soumettre un poème',
        'poems.formSub': 'Partagez des vers originaux dans n’importe quelle langue.',
        'poems.labelTitle': 'Titre du poème',
        'poems.phTitle': 'ex. Pluie sur la cour',
        'poems.labelAuthor': 'Auteur·rice',
        'poems.phAuthor': 'Votre nom ou pseudonyme',
        'poems.labelLanguage': 'Langue',
        'poems.phLanguage': 'ex. Français, മലയാളം, English',
        'poems.labelBody': 'Corps du poème',
        'poems.phBody': 'Écrivez vos strophes ici...',
        'poems.submitBtn': 'Publier sur le mur',
        'poems.wallHint': 'Édition Serif · Persistance locale',
        'poems.readerBadge': 'Contribution lecteur',
        'poems.featuredBadge': '★ À la une',
        'poems.hiddenBadge': 'Masqué',
        'poems.removeBtn': 'Supprimer',
        'poems.countWord': 'poèmes',
        'poems.errTitle': 'Veuillez saisir un titre (au moins 2 caractères).',
        'poems.errAuthor': 'Veuillez saisir un nom d’auteur.',
        'poems.errLanguage': 'Veuillez indiquer la langue.',
        'poems.errBody': 'Veuillez écrire au moins 10 caractères.',
        'poems.successMsg': 'Votre poème a été ajouté au mur de lecture !',
        'thoughts.kicker': '05 · Marginalia & Essais',
        'thoughts.title': 'Pensées & Réflexions',
        'thoughts.intro': 'Courts textes sur la traduction, l’attention lente et la musique de la ponctuation.',
        'thoughts.readMore': 'Lire la suite ↓',
        'thoughts.readLess': 'Réduire ↑',
        'library.kicker': '06 · Salon & Jeux',
        'library.title': 'Divertissements de la bibliothèque',
        'library.intro': 'Testez votre oreille pour l’étymologie et la littérature, ou tirez au sort une citation et un livre.',
        'library.quizTag': 'Quiz Littérature & Étymologie',
        'library.quizReset': 'Recommencer',
        'library.quizNext': 'Question suivante →',
        'library.quizFinish': 'Terminer le quiz',
        'library.scorePrefix': 'Score :',
        'library.questionWord': 'Question',
        'library.quizDoneTitle': 'Quiz terminé',
        'library.quizDoneScore': 'Votre score : {score} sur {total} !',
        'library.quizHigh': 'Véritable philologue : votre flair pour les écritures et les récits est remarquable.',
        'library.quizLow': 'La curiosité est la moitié du chemin. Cliquez sur Recommencer pour rejouer.',
        'library.correctPrefix': 'Exact —',
        'library.wrongPrefix': 'Pas tout à fait —',
        'library.genTag': 'Bureau du hasard',
        'library.genMeta': 'Archive choisie',
        'library.genTitle': 'Tirer un livre & une citation',
        'library.genSub': 'Vous hésitez sur votre lecture du soir ? Tirez un duo littéraire.',
        'library.pairedLabel': 'Lecture associée :',
        'library.genBtn': '✦ Tirer un autre duo',
        'photos.kicker': '07 · Archive visuelle',
        'photos.title': 'Galerie culturelle & littéraire',
        'photos.intro': 'Études visuelles de salles de lecture, caractères mobiles, encriers et bibliothèques calmes. Cliquez pour agrandir.',
        'photos.prev': '← Précédent',
        'photos.next': 'Suivant →',
        'footer.name': 'MaFolio — Carrefour littéraire, linguistique et culturel',
        'footer.note': 'Disponible en malayalam, hindi, allemand, anglais et français.',
        'footer.top': 'Haut de page ↑',
        'apps.kicker': '08 · Outils du quotidien',
        'apps.title': 'Mini-applis linguistiques',
        'apps.intro': 'Trois petits assistants d’écriture simples et chaleureux : clarifier un texte complexe, relire un poème avec douceur ou explorer l’origine d’un mot.',
        'apps.jargon.badge': 'Langage clair',
        'apps.jargon.tag': 'Reformulation + 3 points',
        'apps.jargon.title': 'Traducteur de jargon',
        'apps.jargon.desc': 'Transforme les textes rigides ou complexes en phrases simples et naturelles, avec un résumé en 3 points.',
        'apps.jargon.open': 'Ouvrir l’outil',
        'apps.jargon.modalDesc': 'Collez un texte trop formel pour obtenir une version claire et trois points essentiels.',
        'apps.jargon.label': 'Texte à simplifier',
        'apps.jargon.placeholder': 'Collez ici un e-mail formel, un règlement ou une phrase compliquée...',
        'apps.jargon.action': 'Simplifier le texte',
        'apps.jargon.sample1Label': 'Phrase d’e-mail formel',
        'apps.jargon.sample1Value': 'Pursuant to our earlier communication, please be advised that we are unable to expedite your reimbursement request prior to the conclusion of the quarterly fiscal audit.',
        'apps.jargon.sample2Label': 'Notice officielle',
        'apps.jargon.sample2Value': 'Failure to remit the requisite documentation within the stipulated timeframe may result in the temporary suspension of portal privileges.',
        'apps.poem.badge': 'Relecture douce',
        'apps.poem.tag': 'Respecte votre voix',
        'apps.poem.title': 'Vérificateur de poème',
        'apps.poem.desc': 'Vérifie l’orthographe, la grammaire et le rythme d’un poème avec des conseils bienveillants qui respectent votre voix.',
        'apps.poem.open': 'Vérifier un poème',
        'apps.poem.modalDesc': 'Relisez orthographe, grammaire et rythme tout en gardant votre style personnel.',
        'apps.poem.label': 'Vos vers',
        'apps.poem.placeholder': 'Collez ici une strophe ou un poème entier...',
        'apps.poem.action': 'Vérifier le poème',
        'apps.poem.sample1Label': 'Strophe de 4 vers',
        'apps.poem.sample1Value': 'Morning light spills across the quiet windowsill,\nwhere two sparrows argue about crumbs.\ni forgot to recieve the note last night,\nand the wind turned three pages for me.',
        'apps.poem.sample2Label': 'Distique méditatif',
        'apps.poem.sample2Value': 'Sous le margousier après la pluie,\nchaque flaque garde un éclat de ciel.',
        'apps.roots.badge': '5 langues',
        'apps.roots.tag': 'Origine & astuce mémo',
        'apps.roots.title': 'Racines des mots',
        'apps.roots.desc': 'Saisissez un mot (malayalam, anglais, français, allemand ou espagnol) pour découvrir son origine et une astuce simple.',
        'apps.roots.open': 'Explorer les racines',
        'apps.roots.modalDesc': 'Entrez un mot en malayalam, anglais, français, allemand ou espagnol.',
        'apps.roots.label': 'Entrez un mot',
        'apps.roots.placeholder': 'Ex. : Coir (കയർ), Saudade, Papillon, Fernweh, Sobremesa...',
        'apps.roots.action': 'Explorer le mot',
        'apps.roots.sample1Label': 'Coir (കയർ)',
        'apps.roots.sample1Value': 'Coir (കയർ)',
        'apps.roots.sample2Label': 'Saudade',
        'apps.roots.sample2Value': 'Saudade',
        'apps.modal.trySample': 'Essayer un exemple :',
        'apps.modal.copy': 'Copier',
        'apps.modal.copied': 'Copié !',
        'apps.modal.reset': 'Réinitialiser',
        'apps.modal.closeLabel': 'Fermer la mini-appli',
        'apps.modal.working': 'En cours...',
        'apps.modal.mockBadge': 'Mode démo',
        'apps.modal.liveBadge': 'Assistant en direct',
        'apps.modal.errEmpty': 'Veuillez saisir un texte ou choisir un exemple ci-dessus.',
        'apps.modal.errSpam': 'Envoi bloqué.',
        'apps.modal.errFailed': 'Le service est momentanément indisponible. Réessayez dans un instant.'
      },
      timeline: [
        { era: 'v. 3200 av. J.-C.', shortLabel: 'Cunéiforme', glyph: '𒀀', region: 'Mésopotamie', script: 'Cunéiforme sumérien', heading: 'Coins d’argile humide', summary: 'Né dans les greniers d’Uruk, le stylet de roseau pressait des signes dans l’argile—évoluant jusqu’à noter l’Épopée de Gilgamesh.', shift: 'Du pictogramme au syllabaire', legacy: 'Adopté en akkadien et vieux perse' },
        { era: 'v. 1050 av. J.-C.', shortLabel: 'Phénicien', glyph: '𐤀', region: 'Méditerranée', script: 'Abjad phénicien', heading: 'Vingt-deux consonnes sur les mers', summary: 'Des marchands maritimes ont condensé des centaines de signes en 22 consonnes faciles à apprendre en voyage.', shift: 'Vers l’alphabet consonantique', legacy: 'Ancêtre des alphabets grec, latin & arabe' },
        { era: 'v. 800 ap. J.-C.', shortLabel: 'Bagdad', glyph: 'قلم', region: 'Bagdad', script: 'Calligraphie arabe', heading: 'Le grand mouvement de traduction', summary: 'Les savants ont traduit la philosophie grecque et l’astronomie sanskrite en prose arabe rythmée.', shift: 'Synthèse multilingue', legacy: 'Préserva sciences et poésie antiques' },
        { era: '1443 ap. J.-C.', shortLabel: 'Hangeul', glyph: '한', region: 'Corée', script: 'Hangeul', heading: 'Des lettres modelées sur la bouche', summary: 'Créé sous le roi Sejong pour démocratiser la lecture, le Hangeul dessine la forme de la langue et des lèvres.', shift: 'Écriture phonétique articulatoire', legacy: 'L’un des systèmes les plus logiques' },
        { era: 'Années 1450', shortLabel: 'Imprimerie', glyph: '¶', region: 'Mayence & Europe', script: 'Caractères mobiles', heading: 'Du parchemin aux langues locales', summary: 'Les presses à caractères métalliques ont diffusé romans, essais et poésie dans les langues vernaculaires.', shift: 'Du manuscrit à l’imprimé standardisé', legacy: 'Fixa les orthographes modernes' },
        { era: 'XXIe siècle', shortLabel: 'Renouveau', glyph: 'ᐁ', region: 'Monde', script: 'Archives numériques', heading: 'Voix vivantes sur nos écrans', summary: 'Grâce à Unicode et aux écoles d’immersion, les écritures traditionnelles retrouvent une vie numérique florissante.', shift: 'De l’oralité au numérique', legacy: 'Plus de 160 écritures encodées' }
      ],
      learnCards: [
        { category: 'etymology', label: 'Étymologie', lang: 'Latin → Français', term: 'Salaire', origin: 'Du latin salarium (« argent du sel »)', teaser: 'Pourquoi votre paie partage-t-elle sa racine avec le sel de table ?', detail: 'Les soldats romains recevaient une allocation—salarium—liée à l’achat du sel, précieux conservateur.', example: 'Cousins : sal (espagnol), salary (anglais), salade.' },
        { category: 'untranslatable', label: 'Intraduisible', lang: 'Portugais', term: 'Saudade', origin: 'Du latin solitas (« solitude »)', teaser: 'Une nostalgie douce-amère pleine de gratitude.', detail: 'Désigne le manque mélancolique d’un être ou d’un instant révolu, mêlé à la joie qu’il ait existé.', example: '« Tenho saudades dos verões antigos. »' },
        { category: 'script', label: 'Écritures', lang: 'Latin → Typographie', term: 'Esperluette (&)', origin: 'Ligature du latin « et »', teaser: 'Comment deux petites lettres latines ont fusionné en un signe élégant.', detail: 'Les scribes romains traçaient e et t d’un seul geste, donnant naissance au symbole &.', example: 'Repérez le E + T dans les polices italiques comme Baskerville.' },
        { category: 'etymology', label: 'Étymologie', lang: 'Arabe → Français', term: 'Chiffre', origin: 'De ṣifr (صفر, « zéro »)', teaser: 'Comment le mot signifiant « rien » a fini par désigner un code secret.', detail: 'Le zéro semblait si mystérieux en Europe médiévale que cifra a fini par désigner l’écriture secrète.', example: 'A aussi donné le mot « zéro ».' },
        { category: 'untranslatable', label: 'Intraduisible', lang: 'Danois / Norvégien', term: 'Forelsket', origin: 'Germanique septentrional', teaser: 'Le frisson électrique des tout premiers instants amoureux.', detail: 'L’euphorie légère des premiers jours lorsque quelqu’un occupe toutes vos pensées.', example: 'Distinct de « elsker » (amour durable).' },
        { category: 'script', label: 'Écritures', lang: 'Épigraphie grecque', term: 'Boustrophédon', origin: '« Comme le bœuf tourne »', teaser: 'Inscriptions inversant le sens de lecture à chaque ligne.', detail: 'Une ligne de gauche à droite, la suivante de droite à gauche—comme un sillon tracé dans un champ.', example: 'Les lettres pivotaient elles aussi à chaque retour.' }
      ],
      books: [
        { id: 'book-1', title: 'Empires of the Word', author: 'Nicholas Ostler', category: 'History', catLabel: 'Histoire', year: '2005', color: '#14532D', coverUrl: '', review: 'Une vaste histoire des langues montrant pourquoi certaines conquièrent des continents quand d’autres s’effacent.' },
        { id: 'book-2', title: 'Devotions', author: 'Mary Oliver', category: 'Poetry', catLabel: 'Poésie', year: '2017', color: '#C62828', coverUrl: '', review: 'Des poèmes limpides sur les rivières, les hérons et l’attention patiente.' },
        { id: 'book-3', title: 'Les Villes invisibles', author: 'Italo Calvino', category: 'Fiction', catLabel: 'Fiction', year: '1972', color: '#1E40AF', coverUrl: '', review: 'Marco Polo décrit cinquante-cinq cités imaginaires à Kublai Khan dans une prose poétique.' },
        { id: 'book-4', title: 'Through the Language Glass', author: 'Guy Deutscher', category: 'Linguistics', catLabel: 'Linguistique', year: '2010', color: '#7C4A1E', coverUrl: '', review: 'Comment nos mots pour les couleurs et l’espace teintent subtilement notre perception du réel.' },
        { id: 'book-5', title: 'La Conférence des oiseaux', author: 'Farid al-Din Attar', category: 'Poetry', catLabel: 'Poésie', year: '1177', color: '#9A4816', coverUrl: '', review: 'Une grande allégorie persane en vers où trente oiseaux traversent sept vallées.' },
        { id: 'book-6', title: 'Le Nom de la rose', author: 'Umberto Eco', category: 'Fiction', catLabel: 'Fiction', year: '1980', color: '#2B1D0E', coverUrl: '', review: 'Un mystère médiéval au cœur d’une abbaye labyrinthique et de manuscrits interdits.' }
      ],
      starterPoems: [
        { id: 'seed-1', title: 'Le Dictionnaire de la pluie', author: 'Clara Lindqvist', language: 'Français', body: 'Chaque toit traduit l’orage à sa façon—\nle zinc débat en staccato rapide,\nle chaume boit la cadence en silence,\net la pierre ne garde que la ponctuation froide.', approved: true, featured: true },
        { id: 'seed-2', title: 'Lanternes de papier au crépuscule', author: 'Haruki Sato', language: 'Japonais (trad.)', body: 'Entre deux ruelles de cèdre,\nl’encre sèche plus lentement en octobre ;\nun seul coup de pinceau retient le fleuve\nbien après le retour du passeur.', approved: true, featured: false },
        { id: 'seed-3', title: 'Thé & Marginalia', author: 'Nadia Qureshi', language: 'Ourdou / Français', body: 'La vapeur de cardamome effleure la page quarante-deux,\noù quelqu’un souligna un vers en 1998.\nDeux inconnus partagent le même paragraphe,\nséparés seulement par vingt-huit hivers.', approved: true, featured: false },
        { id: 'seed-4', title: 'La Consonne oubliée', author: 'Mateo Alvarez', language: 'Español', body: 'En la esquina de una vieja biblioteca\nduerme una letra que nadie pronuncia;\nguarda el peso exacto de una promesa\nhecha en voz baja.', approved: true, featured: false }
      ],
      thoughts: [
        {
          id: 'th-1',
          type: 'lead',
          tag: 'Essai principal',
          readTime: '4 min de lecture',
          title: 'Sur le murmure intraduisible de la ponctuation',
          excerpt: 'Bien avant que la syntaxe ne change, la ponctuation trahit la respiration d’une culture—du point d’interrogation inversé espagnol au danda sanskrit.',
          extra1: 'Lorsque les scribes grecs écrivaient sans espaces entre les mots, lire était un acte vocal : il fallait prononcer les syllabes pour trouver les pauses.',
          extra2: 'Chaque virgule et chaque tiret est une petite chorégraphie du silence. Lire lentement, c’est honorer ces soupirs.',
          byline: 'Par Elena Vance · Numéro 14'
        },
        {
          id: 'th-2',
          type: 'quote',
          tag: 'Note de terrain',
          readTime: '',
          title: '',
          excerpt: '« Apprendre une seconde langue, c’est acquérir une seconde âme, pas seulement un second dictionnaire. »',
          extra1: 'La grammaire porte toujours un tempérament et une manière d’habiter le monde.',
          extra2: '',
          byline: ''
        },
        {
          id: 'th-3',
          type: 'note',
          tag: 'Réflexion',
          readTime: '2 min de lecture',
          title: 'Pourquoi nous soulignons encore au crayon',
          excerpt: 'Un trait dans la marge d’un livre de poche est une lettre datée adressée à votre futur vous—la preuve d’un arrêt sur cette ligne.',
          extra1: '',
          extra2: '',
          byline: 'Par Tariq Al-Mansoor'
        },
        {
          id: 'th-4',
          type: 'note',
          tag: 'Traduction',
          readTime: '3 min de lecture',
          title: 'Traduire la neige et la mémoire',
          excerpt: 'L’art de traduire ne réside pas dans l’équivalence littérale, mais dans la recréation de la température émotionnelle d’une strophe.',
          extra1: '',
          extra2: '',
          byline: 'Par Mei-Ling Zhou'
        }
      ],
      quiz: [
        { question: 'Quelle écriture antique servait d’abord à noter les réserves de grains sur de l’argile ?', options: ['Cunéiforme sumérien', 'Hangeul coréen', 'Cyrillique', 'Runes'], correct: 0, explanation: 'Les premières tablettes d’Uruk (v. 3200 av. J.-C.) consignaient des comptes d’orge.' },
        { question: 'Que désignait à l’origine le mot anglais « clue » ?', options: ['Une boussole en laiton', 'Une pelote de fil', 'Une mèche de bougie', 'Un sceau de cire'], correct: 1, explanation: 'Du vieil anglais « clewe » (pelote de fil), en référence au fil d’Ariane.' },
        { question: 'Quelle écriture de 1443 dessine la forme de la bouche lors de l’articulation ?', options: ['Géorgien', 'Arménien', 'Hangeul coréen', 'Devanagari'], correct: 2, explanation: 'Les consonnes du Hangeul reflètent la position de la langue, des lèvres et de la gorge.' },
        { question: 'Qui a écrit : « J’ai toujours imaginé que le Paradis serait une sorte de bibliothèque » ?', options: ['Jorge Luis Borges', 'Virginia Woolf', 'Gabriel García Márquez', 'Octavio Paz'], correct: 0, explanation: 'L’écrivain argentin Jorge Luis Borges est l’auteur de cette phrase célèbre.' },
        { question: 'Que décrit le mot japonais « Tsundoku » ?', options: ['Lire sous les arbres', 'Acheter des livres et les empiler sans les lire', 'Relier de vieux livres', 'Réciter des poèmes'], correct: 1, explanation: 'L’habitude bien connue d’accumuler des livres à lire sur sa table de chevet.' }
      ],
      pairings: [
        { quote: '« Il n’est point de frégate semblable à un livre pour nous emmener au loin. »', author: 'Emily Dickinson', book: 'L’Ombre du vent · Carlos Ruiz Zafón' },
        { quote: '« Les mots sont la drogue la plus puissante utilisée par l’humanité. »', author: 'Rudyard Kipling', book: 'Le Dictionnaire des mots perdus · Pip Williams' },
        { quote: '« Une pièce sans livres est comme un corps sans âme. »', author: 'Cicéron', book: 'La Bibliothèque · Susan Orlean' },
        { quote: '« La poésie naît quand une émotion trouve sa pensée et que la pensée trouve ses mots. »', author: 'Robert Frost', book: 'Bluets · Maggie Nelson' },
        { quote: '« Tous ceux qui errent ne sont pas perdus. »', author: 'J.R.R. Tolkien', book: 'Fictions · Jorge Luis Borges' },
        { quote: '« Chaque langue est une fenêtre ouverte sur la vie. »', author: 'Frank Smith', book: 'Les Villes invisibles · Italo Calvino' }
      ],
      plates: [
        { id: 'photo-fr-1', title: 'L’Arche de lecture silencieuse', location: 'Salle d’Alexandrie', tag: 'Architecture', desc: 'Lumière dorée traversant de hautes voûtes de bibliothèque et des rayons de livres.', wide: true, imageUrl: '' },
        { id: 'photo-fr-2', title: 'Pierre à encre & Calame', location: 'Table de calligraphie', tag: 'Artisanat', desc: 'Plume de bambou taillée à la main près d’un encrier d’ardoise.', wide: false, imageUrl: '' },
        { id: 'photo-fr-3', title: 'Caractères mobiles en plomb', location: 'Atelier de Mayence', tag: 'Typographie', desc: 'Casse typographique prête à recevoir l’encre tiède.', wide: false, imageUrl: '' },
        { id: 'photo-fr-4', title: 'Librairie sous la pluie à Kyoto', location: 'Rue Teramachi', tag: 'Culture', desc: 'Lanternes de papier éclairant les étagères en cèdre un soir d’automne.', wide: true, imageUrl: '' },
        { id: 'photo-fr-5', title: 'Pages au soleil & Café', location: 'Bureau du matin', tag: 'Rituel', desc: 'Une anthologie annotée au crayon près d’une tasse en grès.', wide: true, imageUrl: '' },
        { id: 'photo-fr-6', title: 'Inscription égéenne sur pierre', location: 'Salle d’épigraphie', tag: 'Histoire', desc: 'Capitales grecques gravées dans le grain du calcaire.', wide: false, imageUrl: '' }
      ]
    }
  };

  /* --------------------------------------------------------------------------
     Image Upload / Optimization Helper (for Photo Gallery & Book Covers)
     -------------------------------------------------------------------------- */
  function createPhotoId() {
    return `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function getPlateImageSrc(meta) {
    if (!meta || typeof meta !== 'object') return '';
    return String(meta.imageUrl || meta.image || meta.src || meta.url || meta.dataUrl || '').trim();
  }

  function normalizePlateItem(meta, fallbackId = '') {
    const rawId = meta && meta.id ? String(meta.id).trim() : '';
    return {
      id: rawId || fallbackId || createPhotoId(),
      title: String((meta && meta.title) || '').trim(),
      location: String((meta && meta.location) || '').trim(),
      tag: String((meta && meta.tag) || 'Archive').trim() || 'Archive',
      imageUrl: getPlateImageSrc(meta),
      desc: String((meta && meta.desc) || '').trim(),
      wide: Boolean(meta && meta.wide)
    };
  }

  function findPlateIndex(plates, targetId, fallbackIdx) {
    if (!Array.isArray(plates)) return -1;
    if (targetId) {
      const byId = plates.findIndex((p) => p && p.id === targetId);
      if (byId !== -1) return byId;
    }
    if (typeof fallbackIdx === 'number' && fallbackIdx >= 0 && fallbackIdx < plates.length) {
      return fallbackIdx;
    }
    return -1;
  }

  function compressImageToCanvasDataUrl(img, maxDim, quality) {
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    if (!width || !height) {
      throw new Error('Invalid image dimensions');
    }

    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    // Paint white background first so transparent PNG/WebP images export cleanly to JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  }

  function readImageFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.onload = () => {
        const rawDataUrl = String(reader.result || '');
        if (!rawDataUrl) {
          reject(new Error('Empty image file'));
          return;
        }
        if (file.type === 'image/svg+xml' && rawDataUrl.length <= 200000) {
          resolve(rawDataUrl);
          return;
        }

        const img = new Image();
        img.onload = () => {
          try {
            let compressed = compressImageToCanvasDataUrl(img, 1200, 0.75);
            if (compressed.length > 260000) {
              compressed = compressImageToCanvasDataUrl(img, 960, 0.65);
            }
            if (compressed.length > 360000) {
              compressed = compressImageToCanvasDataUrl(img, 800, 0.55);
            }
            resolve(compressed);
          } catch (err) {
            reject(err);
          }
        };
        img.onerror = () => reject(new Error('Unsupported or unreadable image format. Please use JPG, PNG, or WebP.'));
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  /* --------------------------------------------------------------------------
     Data Management & Persistence Helpers
     -------------------------------------------------------------------------- */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function buildDefaultSiteData() {
    return {
      version: 2,
      logo: null,
      locales: deepClone(DEFAULT_TRANSLATIONS),
      userPoems: readStorage(STORAGE_KEYS.legacyPoems, []).map((p) => ({
        approved: true,
        featured: false,
        ...p,
        isUser: true
      }))
    };
  }

  function mergeSiteData(incoming) {
    const base = buildDefaultSiteData();
    if (!incoming || !incoming.locales) return base;

    if (incoming.logo && typeof incoming.logo === 'object') {
      base.logo = {
        text: typeof incoming.logo.text === 'string' ? incoming.logo.text : '',
        tagline: typeof incoming.logo.tagline === 'string' ? incoming.logo.tagline : '',
        imageUrl: typeof incoming.logo.imageUrl === 'string' ? incoming.logo.imageUrl : '',
        showTextWithImage: incoming.logo.showTextWithImage !== false
      };
    }

    const legacyHeroEyebrows = {
      ml: { eyebrow: 'ലക്കം 14 · ശീതകാല സമാഹാരം', sub: 'ബഹുഭാഷാ ശേഖരം' },
      hi: { eyebrow: 'अंक 14 · शीतकालीन संकलन', sub: 'बहुभाषी अभिलेखागार' },
      de: { eyebrow: 'Ausgabe 14 · Winter-Anthologie', sub: 'Mehrsprachiges Archiv' },
      en: { eyebrow: 'Issue No. 14 · Winter Anthology', sub: 'Multilingual Archive' },
      fr: { eyebrow: 'Numéro 14 · Anthologie d’hiver', sub: 'Archive multilingue' }
    };

    VALID_LANGS.forEach((lang) => {
      if (incoming.locales[lang]) {
        const mergedUi = {
          ...base.locales[lang].ui,
          ...(incoming.locales[lang].ui || {})
        };
        const legacy = legacyHeroEyebrows[lang];
        if (legacy) {
          if (mergedUi['hero.eyebrow'] === legacy.eyebrow) {
            mergedUi['hero.eyebrow'] = base.locales[lang].ui['hero.eyebrow'];
          }
          if (mergedUi['hero.eyebrowSub'] === legacy.sub) {
            mergedUi['hero.eyebrowSub'] = base.locales[lang].ui['hero.eyebrowSub'];
          }
        }
        const mergedLocale = {
          ...base.locales[lang],
          ...incoming.locales[lang],
          ui: mergedUi
        };
        // Preserve saved plates list verbatim (including empty array if user deleted demo photos)
        const sourcePlates = Array.isArray(incoming.locales[lang].plates)
          ? incoming.locales[lang].plates
          : base.locales[lang].plates;
        mergedLocale.plates = Array.isArray(sourcePlates)
          ? sourcePlates.map((plate, idx) =>
            normalizePlateItem(plate, plate && plate.id ? plate.id : `photo-${lang}-${idx + 1}`)
          )
          : [];
        base.locales[lang] = mergedLocale;
      }
    });

    if (Array.isArray(incoming.userPoems)) {
      base.userPoems = incoming.userPoems;
    }
    return base;
  }

  function mergeCloudPoemsIntoSiteData(dbPoems) {
    if (!Array.isArray(dbPoems) || !dbPoems.length) return;

    const dbUserPoems = [];
    const starterMap = new Map();
    dbPoems.forEach((p) => {
      if (!p || !p.id) return;
      if (String(p.id).startsWith('seed-')) {
        starterMap.set(p.id, p);
      } else {
        dbUserPoems.push({ ...p, isUser: true });
      }
    });

    if (dbUserPoems.length) {
      const existingById = new Map((siteData.userPoems || []).map((p) => [p.id, p]));
      dbUserPoems.forEach((p) => existingById.set(p.id, p));
      siteData.userPoems = Array.from(existingById.values());
    }

    if (starterMap.size) {
      VALID_LANGS.forEach((lang) => {
        const list = siteData.locales[lang] && siteData.locales[lang].starterPoems;
        if (!Array.isArray(list)) return;
        list.forEach((sp, i) => {
          if (starterMap.has(sp.id)) {
            list[i] = { ...sp, ...starterMap.get(sp.id), isUser: false };
          }
        });
      });
    }
  }

  function hydrateSiteData() {
    const saved = readStorage(STORAGE_KEYS.siteData, null);
    return mergeSiteData(saved);
  }

  let siteData = hydrateSiteData();
  let currentLang = DEFAULT_LANG;
  let currentRole = null; // null | 'admin' | 'user1' | 'sreegovind' | 'gayathri'
  let authToken = null;

  try {
    const savedLang = localStorage.getItem(STORAGE_KEYS.lang);
    if (savedLang && VALID_LANGS.includes(savedLang)) {
      currentLang = savedLang;
    }
  } catch {
    currentLang = DEFAULT_LANG;
  }

  try {
    const savedRole = sessionStorage.getItem(STORAGE_KEYS.roleSession);
    if (savedRole && VALID_ROLES.includes(savedRole)) {
      currentRole = savedRole;
    }
    authToken = sessionStorage.getItem(STORAGE_KEYS.authToken) || null;
  } catch {
    currentRole = null;
    authToken = null;
  }

  function getSessionAuth() {
    let role = currentRole;
    let token = authToken;
    try {
      const storedRole = sessionStorage.getItem(STORAGE_KEYS.roleSession);
      if (storedRole && VALID_ROLES.includes(storedRole)) {
        role = storedRole;
        currentRole = storedRole;
      } else if (!storedRole) {
        role = null;
        currentRole = null;
      }
      const storedToken = sessionStorage.getItem(STORAGE_KEYS.authToken);
      token = storedToken || null;
      authToken = token;
    } catch {
      // Fall back to in-memory values if sessionStorage is restricted
    }
    return { role, token };
  }

  function isLoggedIn() {
    const { role } = getSessionAuth();
    return Boolean(role && VALID_ROLES.includes(role));
  }

  function isFullAdmin() {
    const { role } = getSessionAuth();
    return role === 'admin';
  }

  function canEditCurrentLanguageSections() {
    const { role } = getSessionAuth();
    if (role === 'admin') return true;
    if (role === 'sreegovind') return currentLang === 'hi';
    if (role === 'gayathri') return currentLang === 'en';
    return false;
  }

  function canEditLearn() {
    return canEditCurrentLanguageSections();
  }

  function canEditBooks() {
    const { role } = getSessionAuth();
    return canEditCurrentLanguageSections() || role === 'user1';
  }

  function canEditPoems() {
    return isLoggedIn();
  }

  function canEditElement(el) {
    const { role } = getSessionAuth();
    if (canEditCurrentLanguageSections()) return true;
    if (role === 'user1') return Boolean(el.closest('#books'));
    return false;
  }

  function getLocaleData() {
    return siteData.locales[currentLang] || siteData.locales[DEFAULT_LANG];
  }

  function t(key) {
    const dict = getLocaleData();
    return dict.ui[key] ?? siteData.locales.en.ui[key] ?? key;
  }

  let toastTimer = null;

  function showToast(message, variant = '') {
    let toast = document.getElementById('folio-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'folio-toast';
      toast.className = 'folio-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.className = `folio-toast${variant ? ` is-${variant}` : ''}`;
    toast.textContent = message;
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 3200);
  }

  function setSaveStatus(msg) {
    const statusEl = document.getElementById('admin-save-status');
    if (statusEl) statusEl.textContent = msg;
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function readErrorMessage(res) {
    try {
      const text = await res.text();
      if (!text) return res.statusText || `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text);
        return parsed.error || parsed.message || text;
      } catch {
        return text;
      }
    } catch {
      return res.statusText || `HTTP ${res.status}`;
    }
  }

  async function fetchRemoteSiteData() {
    const base = getApiBase();
    if (!base) return;

    if (isPlaceholderApiBase()) {
      const msg = `Placeholder API_BASE (${base}) — replace with live Worker URL`;
      console.error(`[MaFolio /api/data] ${msg}`);
      if (isLoggedIn()) setSaveStatus(msg);
      return;
    }

    const endpoint = `${base}/api/data`;
    try {
      const res = await fetchWithTimeout(endpoint, { method: 'GET', cache: 'no-store' });
      if (!res.ok) {
        const errMsg = await readErrorMessage(res);
        console.error('[MaFolio /api/data failed]', {
          url: endpoint,
          status: res.status,
          statusText: res.statusText,
          error: errMsg
        });
        if (isLoggedIn()) setSaveStatus(`Load Error ${res.status}: ${errMsg}`);
        return;
      }
      const json = await res.json();
      if (!json || !json.ok) {
        console.error('[MaFolio /api/data invalid response]', { url: endpoint, body: json });
        if (isLoggedIn()) setSaveStatus(`Load Error: ${(json && json.error) || 'Invalid JSON'}`);
        return;
      }
      if (json.data && json.data.locales) {
        siteData = mergeSiteData(json.data);
      }
      if (Array.isArray(json.poems)) {
        mergeCloudPoemsIntoSiteData(json.poems);
      }
      if ((json.data && json.data.locales) || Array.isArray(json.poems)) {
        writeStorage(STORAGE_KEYS.siteData, siteData);
        writeStorage(STORAGE_KEYS.legacyPoems, siteData.userPoems);
        applyLanguage(currentLang);
      }
    } catch (err) {
      const reason = err && err.name === 'AbortError'
        ? 'Request timed out (check Worker URL)'
        : ((err && err.message) || String(err));
      console.error('[MaFolio /api/data network error]', {
        url: endpoint,
        name: err && err.name,
        message: reason
      });
      if (isLoggedIn()) setSaveStatus(`Load Network/CORS Error: ${reason}`);
    }
  }

  async function refreshPoemsFromD1() {
    const base = getApiBase();
    if (!base || isPlaceholderApiBase()) return false;
    try {
      const res = await fetchWithTimeout(`${base}/api/poems`, { method: 'GET', cache: 'no-store' });
      if (!res.ok) return false;
      const json = await res.json();
      if (json && json.ok && Array.isArray(json.poems)) {
        mergeCloudPoemsIntoSiteData(json.poems);
        writeStorage(STORAGE_KEYS.siteData, siteData);
        writeStorage(STORAGE_KEYS.legacyPoems, siteData.userPoems);
        refreshPoems();
        return true;
      }
    } catch {
      // Ignore refresh failure
    }
    return false;
  }

  function buildAuthHeadersAndCreds(payload = {}) {
    const { role, token } = getSessionAuth();
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    } else if (role && ROLE_CREDENTIALS[role]) {
      payload.username = role;
      payload.password = ROLE_CREDENTIALS[role];
    }
    return { headers, payload, role };
  }

  async function submitPoemToD1(poemPayload) {
    const base = getApiBase();
    if (!base || isPlaceholderApiBase()) {
      return { ok: false, offline: true, error: 'API_BASE not configured.' };
    }

    const { headers, payload } = buildAuthHeadersAndCreds({
      id: poemPayload.id,
      title: poemPayload.title,
      author: poemPayload.author,
      language: poemPayload.language,
      body: poemPayload.body,
      content: poemPayload.body,
      featured: Boolean(poemPayload.featured),
      approved: poemPayload.approved !== false
    });

    const endpoint = `${base}/api/poems`;
    try {
      const res = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json || !json.ok) {
        const errMsg = (json && json.error) || (await readErrorMessage(res));
        console.error('[MaFolio POST /api/poems failed]', {
          url: endpoint,
          status: res.status,
          error: errMsg
        });
        return { ok: false, status: res.status, error: errMsg };
      }

      if (Array.isArray(json.poems)) {
        mergeCloudPoemsIntoSiteData(json.poems);
      }
      await refreshPoemsFromD1();
      return { ok: true, poem: json.poem };
    } catch (err) {
      const reason = (err && err.message) || String(err);
      console.error('[MaFolio POST /api/poems network error]', { url: endpoint, message: reason });
      return { ok: false, offline: true, error: reason };
    }
  }

  async function editPoemInD1(poemId, poemPayload) {
    const base = getApiBase();
    if (!base || isPlaceholderApiBase()) {
      return { ok: false, offline: true, error: 'API_BASE not configured.' };
    }

    const { headers, payload } = buildAuthHeadersAndCreds({
      title: poemPayload.title,
      author: poemPayload.author,
      language: poemPayload.language,
      body: poemPayload.body,
      content: poemPayload.body,
      featured: Boolean(poemPayload.featured),
      approved: poemPayload.approved !== false
    });

    const endpoint = `${base}/api/poems/${encodeURIComponent(poemId)}`;
    try {
      const res = await fetchWithTimeout(endpoint, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json || !json.ok) {
        const errMsg = (json && json.error) || (await readErrorMessage(res));
        console.error('[MaFolio PUT /api/poems failed]', {
          url: endpoint,
          status: res.status,
          error: errMsg
        });
        return { ok: false, status: res.status, error: errMsg };
      }

      if (Array.isArray(json.poems)) {
        mergeCloudPoemsIntoSiteData(json.poems);
      }
      await refreshPoemsFromD1();
      return { ok: true, poem: json.poem };
    } catch (err) {
      const reason = (err && err.message) || String(err);
      console.error('[MaFolio PUT /api/poems network error]', { url: endpoint, message: reason });
      return { ok: false, offline: true, error: reason };
    }
  }

  async function saveToCloud({ reset = false, showFeedback = true } = {}) {
    if (!isLoggedIn()) {
      return { ok: false, status: 401, error: 'Authentication required. Please sign in.' };
    }

    const base = getApiBase();
    if (isPlaceholderApiBase()) {
      const diag = `Placeholder API_BASE (${base}) — set live Worker URL in script.js`;
      console.error(`[MaFolio /api/save] ${diag}`);
      setSaveStatus(diag);
      if (showFeedback) showToast(diag, 'offline');
      return { ok: false, offline: true, error: diag };
    }

    const { headers, payload } = buildAuthHeadersAndCreds(
      reset ? { reset: true } : { siteData }
    );

    const endpoint = `${base}/api/save`;
    try {
      const res = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      }, 15000);

      if (!res.ok) {
        const errMsg = await readErrorMessage(res);
        const diag = `Save Error ${res.status}: ${errMsg}`;
        console.error('[MaFolio /api/save failed]', {
          url: endpoint,
          status: res.status,
          statusText: res.statusText,
          error: errMsg
        });
        setSaveStatus(diag);
        if (showFeedback) showToast(diag, 'offline');
        return { ok: false, status: res.status, error: diag };
      }

      const json = await res.json();
      if (!json || !json.ok) {
        const errMsg = (json && json.error) || 'Unexpected response from /api/save';
        const diag = `Save Error (${res.status}): ${errMsg}`;
        console.error('[MaFolio /api/save failed]', {
          url: endpoint,
          status: res.status,
          error: errMsg
        });
        setSaveStatus(diag);
        if (showFeedback) showToast(diag, 'offline');
        return { ok: false, status: res.status, error: diag };
      }

      if (json.data && json.data.locales) {
        siteData = mergeSiteData(json.data);
        writeStorage(STORAGE_KEYS.siteData, siteData);
        writeStorage(STORAGE_KEYS.legacyPoems, siteData.userPoems);
      }

      refreshGallery();
      setSaveStatus('Saved to cloud database');
      if (showFeedback) showToast('Saved to cloud database', 'cloud');
      return { ok: true, data: json.data || siteData };
    } catch (err) {
      const reason = err && err.name === 'AbortError'
        ? 'Request timed out (check Worker URL)'
        : ((err && err.message) || String(err));
      const diag = `Network/CORS Error: ${reason}`;
      console.error('[MaFolio /api/save network error]', {
        url: endpoint,
        name: err && err.name,
        message: reason
      });
      setSaveStatus(diag);
      if (showFeedback) showToast(diag, 'offline');
      return { ok: false, offline: true, error: diag };
    }
  }

  async function persistSiteData(msg = 'Saved locally') {
    writeStorage(STORAGE_KEYS.siteData, siteData);
    writeStorage(STORAGE_KEYS.legacyPoems, siteData.userPoems);
    if (!isLoggedIn()) {
      setSaveStatus(msg);
      return { ok: true, localOnly: true };
    }
    setSaveStatus('Saving to cloud database...');
    return await saveToCloud({ showFeedback: true });
  }

  /* --------------------------------------------------------------------------
     Admin Modal Helpers (Login & Dynamic Item Editor)
     -------------------------------------------------------------------------- */
  let activeModalSubmit = null;

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.hidden = false;
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.hidden = true;
  }

  function openItemEditor({ kicker, title, fields, initialValues = {}, skipSiteSave = false, onSubmit }) {
    const kickerEl = document.getElementById('admin-item-kicker');
    const titleEl = document.getElementById('admin-item-title');
    const fieldsEl = document.getElementById('admin-item-fields');
    const itemFormEl = document.getElementById('admin-item-form');
    const itemErrorEl = document.getElementById('admin-item-error');
    const submitBtnEl = document.getElementById('admin-item-submit-btn');

    kickerEl.textContent = kicker;
    titleEl.textContent = title;
    fieldsEl.innerHTML = '';
    if (itemErrorEl) itemErrorEl.textContent = '';
    if (itemFormEl) itemFormEl.dataset.imageProcessing = 'false';
    if (submitBtnEl) {
      submitBtnEl.disabled = false;
      submitBtnEl.textContent = 'Apply Changes';
    }

    fields.forEach((f) => {
      const wrap = document.createElement('div');

      if (f.type === 'checkbox') {
        const label = document.createElement('label');
        label.className = 'admin-checkbox-row';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.name = f.name;
        input.checked = Boolean(initialValues[f.name]);
        const span = document.createElement('span');
        span.textContent = f.label;
        label.append(input, span);
        wrap.appendChild(label);
      } else if (f.type === 'image') {
        const label = document.createElement('label');
        label.textContent = f.label;
        label.setAttribute('for', `admin-field-${f.name}`);

        const picker = document.createElement('div');
        picker.className = 'admin-image-picker';

        const urlInput = document.createElement('input');
        urlInput.type = 'text';
        urlInput.id = `admin-field-${f.name}`;
        urlInput.name = f.name;
        urlInput.value = initialValues[f.name] ?? '';
        urlInput.placeholder = f.placeholder || 'Paste image URL (https://...) or upload below';

        const uploadRow = document.createElement('div');
        uploadRow.className = 'admin-upload-row';

        const fileLabel = document.createElement('label');
        fileLabel.className = 'admin-file-label';
        fileLabel.textContent = 'Upload from computer';

        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.hidden = true;
        fileLabel.appendChild(fileInput);

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'admin-btn';
        clearBtn.textContent = 'Clear Photo';

        uploadRow.append(fileLabel, clearBtn);

        const preview = document.createElement('div');
        preview.className = 'admin-image-preview';

        function syncPreview() {
          const val = urlInput.value.trim();
          preview.innerHTML = '';
          if (val) {
            const img = document.createElement('img');
            img.src = val;
            img.alt = 'Preview';
            img.onerror = () => {
              preview.textContent = 'Preview unavailable — check image URL';
            };
            preview.appendChild(img);
          } else {
            preview.textContent = 'No photo selected (shows clean neutral frame)';
          }
        }

        urlInput.addEventListener('input', syncPreview);

        fileInput.addEventListener('change', async (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          if (itemErrorEl) itemErrorEl.textContent = '';
          if (itemFormEl) itemFormEl.dataset.imageProcessing = 'true';
          if (submitBtnEl) {
            submitBtnEl.disabled = true;
            submitBtnEl.textContent = 'Compressing photo...';
          }
          preview.textContent = 'Compressing photo...';
          try {
            const dataUrl = await readImageFileAsDataUrl(file);
            urlInput.value = dataUrl;
            syncPreview();
          } catch (err) {
            preview.textContent = (err && err.message) || 'Could not load image file.';
          } finally {
            if (itemFormEl) itemFormEl.dataset.imageProcessing = 'false';
            if (submitBtnEl) {
              submitBtnEl.disabled = false;
              submitBtnEl.textContent = 'Apply Changes';
            }
          }
        });

        clearBtn.addEventListener('click', () => {
          urlInput.value = '';
          fileInput.value = '';
          syncPreview();
        });

        syncPreview();
        picker.append(urlInput, uploadRow, preview);
        wrap.append(label, picker);
      } else {
        const label = document.createElement('label');
        label.textContent = f.label;
        label.setAttribute('for', `admin-field-${f.name}`);

        let control;
        if (f.type === 'textarea') {
          control = document.createElement('textarea');
          control.rows = f.rows || 4;
          control.value = initialValues[f.name] ?? '';
        } else if (f.type === 'select') {
          control = document.createElement('select');
          f.options.forEach((opt) => {
            const optionEl = document.createElement('option');
            optionEl.value = opt.value;
            optionEl.textContent = opt.label;
            control.appendChild(optionEl);
          });
          control.value = String(initialValues[f.name] ?? f.options[0].value);
        } else {
          control = document.createElement('input');
          control.type = f.type || 'text';
          control.value = initialValues[f.name] ?? '';
          if (f.placeholder) control.placeholder = f.placeholder;
        }

        control.id = `admin-field-${f.name}`;
        control.name = f.name;
        if (f.required) control.required = true;
        wrap.append(label, control);
      }

      fieldsEl.appendChild(wrap);
    });

    activeModalSubmit = async (values) => {
      const beforeData = skipSiteSave ? null : deepClone(siteData);
      const submitResult = await onSubmit(values);
      if (submitResult && submitResult.ok === false) {
        return submitResult;
      }
      if (!skipSiteSave) {
        const saveRes = await persistSiteData('Updated & Saved');
        if (isLoggedIn() && (!saveRes || !saveRes.ok)) {
          if (beforeData) {
            siteData = beforeData;
            writeStorage(STORAGE_KEYS.siteData, siteData);
            writeStorage(STORAGE_KEYS.legacyPoems, siteData.userPoems);
            applyLanguage(currentLang);
          }
          return {
            ok: false,
            error: (saveRes && saveRes.error) || 'Failed to save changes to cloud database.'
          };
        }
      }
      return { ok: true };
    };

    openModal('admin-item-modal');
    const firstInput = fieldsEl.querySelector('input, textarea, select');
    if (firstInput) firstInput.focus();
  }

  /* --------------------------------------------------------------------------
     Theme Pills, Navigation & Scroll Reveal
     -------------------------------------------------------------------------- */
  function initThemePills() {
    const pills = Array.from(document.querySelectorAll('.theme-pill[data-theme-choice]'));
    let initialTheme = DEFAULT_THEME;

    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved && VALID_THEMES.includes(saved)) {
        initialTheme = saved;
      }
    } catch {
      initialTheme = DEFAULT_THEME;
    }

    function applyTheme(theme) {
      document.body.setAttribute('data-theme', theme);
      pills.forEach((pill) => {
        const isActive = pill.dataset.themeChoice === theme;
        pill.classList.toggle('active', isActive);
        pill.setAttribute('aria-pressed', String(isActive));
      });
    }

    applyTheme(initialTheme);

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const chosen = pill.dataset.themeChoice;
        if (!VALID_THEMES.includes(chosen)) return;
        applyTheme(chosen);
        try {
          localStorage.setItem(STORAGE_KEYS.theme, chosen);
        } catch {
          // Ignore storage errors
        }
      });
    });
  }

  function initNavigation() {
    const menuBtn = document.getElementById('menu-toggle');
    const nav = document.getElementById('site-nav');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));

    menuBtn.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = `#${entry.target.id}`;
              navLinks.forEach((link) => {
                link.classList.toggle('active', link.getAttribute('href') === id);
              });
            }
          });
        },
        { rootMargin: '-35% 0px -55% 0px' }
      );
      sections.forEach((sec) => observer.observe(sec));
    }
  }

  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* --------------------------------------------------------------------------
     Section Renderers & Admin CRUD Wiring
     -------------------------------------------------------------------------- */
  let refreshTimeline = () => {};
  let refreshLearn = () => {};
  let refreshBooks = () => {};
  let refreshPoems = () => {};
  let refreshThoughts = () => {};
  let refreshLibrary = () => {};
  let refreshGallery = () => {};
  let refreshMiniApps = () => {};

  function initTimeline() {
    const trackEl = document.getElementById('timeline-track');
    const glyphEl = document.getElementById('timeline-glyph');
    const eraEl = document.getElementById('timeline-era');
    const regionEl = document.getElementById('timeline-region');
    const scriptEl = document.getElementById('timeline-script');
    const headingEl = document.getElementById('timeline-heading');
    const summaryEl = document.getElementById('timeline-summary');
    const shiftEl = document.getElementById('timeline-shift');
    const legacyEl = document.getElementById('timeline-legacy');
    const counterEl = document.getElementById('timeline-counter');
    const prevBtn = document.getElementById('timeline-prev');
    const nextBtn = document.getElementById('timeline-next');

    const addBtn = document.getElementById('add-timeline-btn');
    const editBtn = document.getElementById('edit-timeline-btn');
    const delBtn = document.getElementById('delete-timeline-btn');

    let activeIndex = 0;

    function render() {
      const data = getLocaleData().timeline;
      if (!data.length) {
        trackEl.innerHTML = '';
        headingEl.textContent = 'No milestones yet';
        summaryEl.textContent = 'Click + Add Milestone in Admin Mode to create one.';
        counterEl.textContent = '0 / 0';
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        return;
      }

      activeIndex = Math.max(0, Math.min(activeIndex, data.length - 1));
      trackEl.innerHTML = '';

      data.forEach((item, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `timeline-node${idx === activeIndex ? ' active' : ''}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(idx === activeIndex));

        const eraSpan = document.createElement('span');
        eraSpan.className = 'timeline-node-era';
        eraSpan.textContent = item.era;

        const labelSpan = document.createElement('span');
        labelSpan.className = 'timeline-node-label';
        labelSpan.textContent = item.shortLabel;

        btn.append(eraSpan, labelSpan);
        btn.addEventListener('click', () => {
          activeIndex = idx;
          render();
        });
        trackEl.appendChild(btn);
      });

      const current = data[activeIndex];
      glyphEl.textContent = current.glyph || '§';
      eraEl.textContent = current.era;
      regionEl.textContent = current.region;
      scriptEl.textContent = current.script;
      headingEl.textContent = current.heading;
      summaryEl.textContent = current.summary;
      shiftEl.textContent = current.shift;
      legacyEl.textContent = current.legacy;
      counterEl.textContent = `${activeIndex + 1} / ${data.length}`;

      prevBtn.disabled = activeIndex === 0;
      nextBtn.disabled = activeIndex === data.length - 1;
    }

    prevBtn.addEventListener('click', () => {
      if (activeIndex > 0) {
        activeIndex -= 1;
        render();
      }
    });

    nextBtn.addEventListener('click', () => {
      const len = getLocaleData().timeline.length;
      if (activeIndex < len - 1) {
        activeIndex += 1;
        render();
      }
    });

    const timelineFields = [
      { name: 'era', label: 'Year / Era', required: true },
      { name: 'shortLabel', label: 'Timeline Tab Label', required: true },
      { name: 'glyph', label: 'Script Glyph / Symbol', required: true },
      { name: 'region', label: 'Region', required: true },
      { name: 'script', label: 'Script Name', required: true },
      { name: 'heading', label: 'Headline', required: true },
      { name: 'summary', label: 'Description', type: 'textarea', rows: 3, required: true },
      { name: 'shift', label: 'Key Shift', required: true },
      { name: 'legacy', label: 'Legacy', required: true }
    ];

    addBtn.addEventListener('click', () => {
      openItemEditor({
        kicker: `Language Histories (${currentLang})`,
        title: 'Add Timeline Milestone',
        fields: timelineFields,
        initialValues: { glyph: '§' },
        onSubmit: (vals) => {
          getLocaleData().timeline.push(vals);
          activeIndex = getLocaleData().timeline.length - 1;
          render();
        }
      });
    });

    editBtn.addEventListener('click', () => {
      const data = getLocaleData().timeline;
      if (!data.length) return;
      openItemEditor({
        kicker: `Language Histories (${currentLang})`,
        title: 'Edit Timeline Milestone',
        fields: timelineFields,
        initialValues: data[activeIndex],
        onSubmit: (vals) => {
          data[activeIndex] = vals;
          render();
        }
      });
    });

    delBtn.addEventListener('click', () => {
      const data = getLocaleData().timeline;
      if (!data.length) return;
      if (!confirm('Delete this timeline milestone?')) return;
      data.splice(activeIndex, 1);
      activeIndex = Math.max(0, activeIndex - 1);
      persistSiteData('Milestone deleted');
      render();
    });

    refreshTimeline = render;
    render();
  }

  function initLearningHub() {
    const grid = document.getElementById('learn-grid');
    const filterButtons = document.querySelectorAll('[data-learn-filter]');
    const addBtn = document.getElementById('add-learn-btn');
    let currentFilter = 'all';

    const learnFields = [
      {
        name: 'category',
        label: 'Category',
        type: 'select',
        options: [
          { value: 'etymology', label: 'Etymology' },
          { value: 'untranslatable', label: 'Untranslatable' },
          { value: 'script', label: 'Scripts' }
        ]
      },
      { name: 'label', label: 'Badge Label', required: true },
      { name: 'lang', label: 'Language / Origin Tag', required: true },
      { name: 'term', label: 'Word / Term', required: true },
      { name: 'origin', label: 'Root / Etymology Line', required: true },
      { name: 'teaser', label: 'Front Teaser', type: 'textarea', rows: 2, required: true },
      { name: 'detail', label: 'Reveal Story / Detail', type: 'textarea', rows: 3, required: true },
      { name: 'example', label: 'Example / Cognates', required: true }
    ];

    function render() {
      const cards = getLocaleData().learnCards;
      grid.innerHTML = '';

      cards.forEach((item, originalIndex) => {
        if (currentFilter !== 'all' && item.category !== currentFilter) return;

        const card = document.createElement('article');
        card.className = 'learn-card card';
        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.setAttribute('aria-expanded', 'false');

        const top = document.createElement('div');
        const metaRow = document.createElement('div');
        metaRow.className = 'card-meta-row';
        const tag = document.createElement('span');
        tag.className = 'tag tag-accent';
        tag.textContent = item.label;
        const lang = document.createElement('span');
        lang.className = 'meta-lang';
        lang.textContent = item.lang;
        metaRow.append(tag, lang);

        const term = document.createElement('h3');
        term.className = 'learn-term';
        term.textContent = item.term;

        const origin = document.createElement('p');
        origin.className = 'learn-origin';
        origin.textContent = item.origin;

        const teaser = document.createElement('p');
        teaser.className = 'learn-teaser';
        teaser.textContent = item.teaser;

        top.append(metaRow, term, origin, teaser);

        const revealBox = document.createElement('div');
        revealBox.className = 'learn-reveal-box';
        revealBox.hidden = true;

        const detail = document.createElement('p');
        detail.className = 'learn-detail-text';
        detail.textContent = item.detail;

        const example = document.createElement('p');
        example.className = 'learn-example';
        example.textContent = item.example;
        revealBox.append(detail, example);

        const hint = document.createElement('span');
        hint.className = 'learn-toggle-hint';
        hint.textContent = t('learn.reveal');

        card.append(top, revealBox, hint);

        if (canEditLearn()) {
          const adminBar = document.createElement('div');
          adminBar.className = 'admin-card-actions admin-only';

          const eBtn = document.createElement('button');
          eBtn.type = 'button';
          eBtn.className = 'admin-btn';
          eBtn.textContent = 'Edit';
          eBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openItemEditor({
              kicker: `Learning Hub (${currentLang})`,
              title: 'Edit Learning Card',
              fields: learnFields,
              initialValues: item,
              onSubmit: (vals) => {
                cards[originalIndex] = vals;
                render();
              }
            });
          });

          const dBtn = document.createElement('button');
          dBtn.type = 'button';
          dBtn.className = 'admin-btn admin-btn-danger';
          dBtn.textContent = 'Delete';
          dBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (!confirm('Delete this learning card?')) return;
            cards.splice(originalIndex, 1);
            persistSiteData('Card deleted');
            render();
          });

          adminBar.append(eBtn, dBtn);
          card.appendChild(adminBar);
        }

        function toggleReveal() {
          const isOpen = !revealBox.hidden;
          revealBox.hidden = isOpen;
          card.setAttribute('aria-expanded', String(!isOpen));
          hint.textContent = isOpen ? t('learn.reveal') : t('learn.hide');
        }

        card.addEventListener('click', toggleReveal);
        card.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleReveal();
          }
        });

        grid.appendChild(card);
      });
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.learnFilter;
        render();
      });
    });

    addBtn.addEventListener('click', () => {
      openItemEditor({
        kicker: `Learning Hub (${currentLang})`,
        title: 'Add Learning Card',
        fields: learnFields,
        initialValues: { category: 'etymology', label: 'Etymology' },
        onSubmit: (vals) => {
          getLocaleData().learnCards.push(vals);
          render();
        }
      });
    });

    refreshLearn = render;
    render();
  }

  function initBooks() {
    const grid = document.getElementById('books-grid');
    const filterButtons = document.querySelectorAll('[data-book-filter]');
    const addBtn = document.getElementById('add-book-btn');
    let currentCategory = 'all';
    let savedIds = readStorage(STORAGE_KEYS.savedBooks, []);

    const bookFields = [
      { name: 'title', label: 'Book Title', required: true },
      { name: 'author', label: 'Author', required: true },
      {
        name: 'category',
        label: 'Category Key',
        type: 'select',
        options: [
          { value: 'History', label: 'History' },
          { value: 'Poetry', label: 'Poetry' },
          { value: 'Fiction', label: 'Fiction' },
          { value: 'Linguistics', label: 'Linguistics' }
        ]
      },
      { name: 'catLabel', label: 'Display Category Label', required: true },
      { name: 'year', label: 'Year', required: true },
      { name: 'color', label: 'Cover Accent Color (Hex)', placeholder: '#14532D' },
      { name: 'coverUrl', label: 'Cover Photo (Paste URL or Upload)', type: 'image', placeholder: 'https://...' },
      { name: 'review', label: 'Short Review', type: 'textarea', rows: 3, required: true }
    ];

    function render() {
      const books = getLocaleData().books;
      grid.innerHTML = '';

      books.forEach((book, originalIndex) => {
        if (currentCategory !== 'all' && book.category !== currentCategory) return;

        const isSaved = savedIds.includes(book.id);
        const card = document.createElement('article');
        card.className = 'book-card card';

        const cover = document.createElement('div');
        cover.className = `book-cover${book.coverUrl ? ' has-image' : ''}`;
        cover.style.background = `linear-gradient(145deg, ${book.color || '#14532D'}, #111111)`;

        if (book.coverUrl) {
          const img = document.createElement('img');
          img.className = 'book-cover-img';
          img.src = book.coverUrl;
          img.alt = book.title;
          img.loading = 'lazy';
          cover.appendChild(img);
        }

        const coverCat = document.createElement('span');
        coverCat.className = 'book-cover-cat';
        coverCat.textContent = book.catLabel;

        const coverTitle = document.createElement('h3');
        coverTitle.className = 'book-cover-title';
        coverTitle.textContent = book.title;

        const coverAuthor = document.createElement('span');
        coverAuthor.className = 'book-cover-author';
        coverAuthor.textContent = book.author;

        cover.append(coverCat, coverTitle, coverAuthor);

        const meta = document.createElement('div');
        meta.className = 'book-meta';
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = book.catLabel;
        const year = document.createElement('span');
        year.className = 'book-year';
        year.textContent = book.year;
        meta.append(tag, year);

        const review = document.createElement('p');
        review.className = 'book-review';
        review.textContent = book.review;

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = `book-save-btn${isSaved ? ' saved' : ''}`;
        saveBtn.setAttribute('aria-pressed', String(isSaved));
        saveBtn.textContent = isSaved ? t('books.saved') : t('books.save');

        saveBtn.addEventListener('click', () => {
          if (savedIds.includes(book.id)) {
            savedIds = savedIds.filter((id) => id !== book.id);
          } else {
            savedIds.push(book.id);
          }
          writeStorage(STORAGE_KEYS.savedBooks, savedIds);
          render();
        });

        card.append(cover, meta, review, saveBtn);

        if (canEditBooks()) {
          const adminBar = document.createElement('div');
          adminBar.className = 'admin-card-actions admin-only editor-books-only';

          const eBtn = document.createElement('button');
          eBtn.type = 'button';
          eBtn.className = 'admin-btn';
          eBtn.textContent = 'Edit';
          eBtn.addEventListener('click', () => {
            openItemEditor({
              kicker: `Books & Reading Corner (${currentLang})`,
              title: 'Edit Book',
              fields: bookFields,
              initialValues: book,
              onSubmit: (vals) => {
                books[originalIndex] = { ...book, ...vals };
                render();
              }
            });
          });

          const dBtn = document.createElement('button');
          dBtn.type = 'button';
          dBtn.className = 'admin-btn admin-btn-danger';
          dBtn.textContent = 'Delete';
          dBtn.addEventListener('click', () => {
            if (!confirm('Delete this book entry?')) return;
            books.splice(originalIndex, 1);
            persistSiteData('Book deleted');
            render();
          });

          adminBar.append(eBtn, dBtn);
          card.appendChild(adminBar);
        }

        grid.appendChild(card);
      });
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.bookFilter;
        render();
      });
    });

    addBtn.addEventListener('click', () => {
      openItemEditor({
        kicker: `Books & Reading Corner (${currentLang})`,
        title: 'Add Book',
        fields: bookFields,
        initialValues: { category: 'Fiction', catLabel: 'Fiction', color: '#14532D', year: '2026' },
        onSubmit: (vals) => {
          getLocaleData().books.push({ id: `book-${Date.now()}`, ...vals });
          render();
        }
      });
    });

    refreshBooks = render;
    render();
  }

  function initPoems() {
    const form = document.getElementById('poem-form');
    const titleInput = document.getElementById('poem-title');
    const authorInput = document.getElementById('poem-author');
    const langInput = document.getElementById('poem-language');
    const bodyInput = document.getElementById('poem-body');
    const charCount = document.getElementById('poem-char-count');
    const feedback = document.getElementById('poem-feedback');
    const wall = document.getElementById('poem-wall');
    const countLabel = document.getElementById('poem-count');
    const addBtn = document.getElementById('add-poem-btn');

    const errTitle = document.getElementById('err-title');
    const errAuthor = document.getElementById('err-author');
    const errLanguage = document.getElementById('err-language');
    const errBody = document.getElementById('err-body');

    const poemAdminFields = [
      { name: 'title', label: 'Poem Title', required: true },
      { name: 'author', label: 'Author', required: true },
      { name: 'language', label: 'Language', required: true },
      { name: 'body', label: 'Poem Body', type: 'textarea', rows: 5, required: true },
      { name: 'featured', label: 'Featured Poem (Pin to top)', type: 'checkbox' },
      { name: 'approved', label: 'Approved / Visible to Visitors', type: 'checkbox' }
    ];

    const poemEditorFields = [
      { name: 'title', label: 'Poem Title', required: true },
      { name: 'author', label: 'Author', required: true },
      { name: 'language', label: 'Language', required: true },
      { name: 'body', label: 'Poem Body', type: 'textarea', rows: 5, required: true }
    ];

    function showPoemFeedback(message, isError = false) {
      feedback.textContent = message;
      feedback.classList.toggle('is-error', isError);
    }

    function renderWall() {
      const starterList = getLocaleData().starterPoems.map((p, idx) => ({
        item: p,
        source: 'starter',
        idx
      }));
      const userList = siteData.userPoems.map((p, idx) => ({
        item: p,
        source: 'user',
        idx
      }));

      let combined = [...userList, ...starterList];
      if (!isFullAdmin()) {
        combined = combined.filter((entry) => entry.item.approved !== false);
      }

      // Featured poems float to the top
      combined.sort((a, b) => Number(Boolean(b.item.featured)) - Number(Boolean(a.item.featured)));

      wall.innerHTML = '';
      countLabel.textContent = `${combined.length} ${t('poems.countWord')}`;

      combined.forEach(({ item: poem, source, idx }) => {
        const card = document.createElement('article');
        const isApproved = poem.approved !== false;
        card.className = `poem-card card${poem.featured ? ' is-featured' : ''}${!isApproved ? ' is-hidden-draft' : ''}`;

        const top = document.createElement('div');
        const metaRow = document.createElement('div');
        metaRow.className = 'card-meta-row';

        const langTag = document.createElement('span');
        langTag.className = source === 'user' ? 'tag tag-accent' : 'tag';
        langTag.textContent = poem.language;
        metaRow.appendChild(langTag);

        if (poem.featured) {
          const featBadge = document.createElement('span');
          featBadge.className = 'tag tag-accent';
          featBadge.textContent = t('poems.featuredBadge');
          metaRow.appendChild(featBadge);
        } else if (source === 'user') {
          const badge = document.createElement('span');
          badge.className = 'meta-lang';
          badge.textContent = t('poems.readerBadge');
          metaRow.appendChild(badge);
        }

        if (!isApproved) {
          const hidBadge = document.createElement('span');
          hidBadge.className = 'meta-lang';
          hidBadge.textContent = t('poems.hiddenBadge');
          metaRow.appendChild(hidBadge);
        }

        const titleEl = document.createElement('h3');
        titleEl.className = 'poem-card-title';
        titleEl.textContent = poem.title;

        const bodyEl = document.createElement('p');
        bodyEl.className = 'poem-body';
        bodyEl.textContent = poem.body;

        top.append(metaRow, titleEl, bodyEl);

        const footer = document.createElement('div');
        footer.className = 'poem-card-footer';
        const authorEl = document.createElement('span');
        authorEl.textContent = `— ${poem.author}`;
        footer.appendChild(authorEl);

        card.append(top, footer);

        const allowCardEdit = source === 'user' ? canEditPoems() : canEditCurrentLanguageSections();
        if (allowCardEdit || isFullAdmin()) {
          const adminBar = document.createElement('div');
          adminBar.className = 'admin-card-actions admin-only poem-editor-only';
          const targetArr = source === 'user' ? siteData.userPoems : getLocaleData().starterPoems;

          if (isFullAdmin()) {
            const featBtn = document.createElement('button');
            featBtn.type = 'button';
            featBtn.className = `admin-btn${poem.featured ? ' admin-btn-active' : ''}`;
            featBtn.textContent = poem.featured ? '★ Featured' : '☆ Feature';
            featBtn.addEventListener('click', () => {
              targetArr[idx].featured = !targetArr[idx].featured;
              persistSiteData('Poem updated');
              renderWall();
            });

            const appBtn = document.createElement('button');
            appBtn.type = 'button';
            appBtn.className = `admin-btn${isApproved ? ' admin-btn-active' : ''}`;
            appBtn.textContent = isApproved ? '✓ Approved' : 'Hidden';
            appBtn.addEventListener('click', () => {
              targetArr[idx].approved = !isApproved;
              persistSiteData('Visibility updated');
              renderWall();
            });
            adminBar.append(featBtn, appBtn);
          }

          if (allowCardEdit) {
            const eBtn = document.createElement('button');
            eBtn.type = 'button';
            eBtn.className = 'admin-btn';
            eBtn.textContent = 'Edit';
            eBtn.addEventListener('click', () => {
              openItemEditor({
                kicker: 'Poem Showcase',
                title: 'Edit Poem',
                fields: isFullAdmin() ? poemAdminFields : poemEditorFields,
                initialValues: { approved: isApproved, featured: Boolean(poem.featured), ...poem },
                skipSiteSave: true,
                onSubmit: async (vals) => {
                  const prevItem = deepClone(targetArr[idx]);
                  const updatedPayload = {
                    ...targetArr[idx],
                    title: vals.title,
                    author: vals.author,
                    language: vals.language,
                    body: vals.body,
                    featured: isFullAdmin() ? Boolean(vals.featured) : Boolean(poem.featured),
                    approved: isFullAdmin() ? Boolean(vals.approved) : isApproved
                  };

                  targetArr[idx] = updatedPayload;
                  const result = await saveToCloud({ showFeedback: true });

                  if (result.ok) {
                    showPoemFeedback('Poem updated and saved to cloud database.', false);
                    renderWall();
                  } else {
                    targetArr[idx] = prevItem;
                    const errText = result.status
                      ? `Save Error ${result.status}: ${result.error}`
                      : `Network/CORS Error: ${result.error}`;
                    showPoemFeedback(errText, true);
                    renderWall();
                  }
                }
              });
            });
            adminBar.appendChild(eBtn);
          }

          if (isFullAdmin()) {
            const dBtn = document.createElement('button');
            dBtn.type = 'button';
            dBtn.className = 'admin-btn admin-btn-danger';
            dBtn.textContent = 'Delete';
            dBtn.addEventListener('click', () => {
              if (!confirm('Delete this poem?')) return;
              targetArr.splice(idx, 1);
              persistSiteData('Poem deleted');
              renderWall();
            });
            adminBar.appendChild(dBtn);
          }

          card.appendChild(adminBar);
        }

        wall.appendChild(card);
      });
    }

    function clearErrors() {
      [titleInput, authorInput, langInput, bodyInput].forEach((el) => el.classList.remove('has-error'));
      [errTitle, errAuthor, errLanguage, errBody].forEach((el) => (el.textContent = ''));
      showPoemFeedback('', false);
    }

    bodyInput.addEventListener('input', () => {
      charCount.textContent = `${bodyInput.value.length} / 1200`;
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors();

      const title = titleInput.value.trim();
      const author = authorInput.value.trim();
      const language = langInput.value.trim();
      const body = bodyInput.value.trim();

      let isValid = true;
      if (title.length < 2) {
        errTitle.textContent = t('poems.errTitle');
        titleInput.classList.add('has-error');
        isValid = false;
      }
      if (author.length < 2) {
        errAuthor.textContent = t('poems.errAuthor');
        authorInput.classList.add('has-error');
        isValid = false;
      }
      if (language.length < 2) {
        errLanguage.textContent = t('poems.errLanguage');
        langInput.classList.add('has-error');
        isValid = false;
      }
      if (body.length < 10) {
        errBody.textContent = t('poems.errBody');
        bodyInput.classList.add('has-error');
        isValid = false;
      }

      if (!isValid) return;

      const newPoem = {
        id: `user-${Date.now()}`,
        title,
        author,
        language,
        body,
        isUser: true,
        approved: true,
        featured: false
      };

      showPoemFeedback('Publishing poem...', false);

      if (isLoggedIn()) {
        const prevUserPoems = deepClone(siteData.userPoems);
        siteData.userPoems.unshift(newPoem);
        const result = await saveToCloud({ showFeedback: true });

        if (result.ok) {
          form.reset();
          charCount.textContent = '0 / 1200';
          showPoemFeedback(t('poems.successMsg'), false);
          renderWall();
        } else {
          siteData.userPoems = prevUserPoems;
          const errText = result.status
            ? `Unable to publish (${result.status}): ${result.error}`
            : `Unable to publish (Network/CORS): ${result.error}`;
          showPoemFeedback(errText, true);
        }
        return;
      }

      const result = await submitPoemToD1(newPoem);
      if (result.ok) {
        form.reset();
        charCount.textContent = '0 / 1200';
        showPoemFeedback(t('poems.successMsg'), false);
        showToast('Saved to cloud database', 'cloud');
        renderWall();
      } else if (!result.offline) {
        const errText = `Unable to publish (${result.status || 'Error'}): ${result.error}`;
        showPoemFeedback(errText, true);
        showToast(errText, 'offline');
      } else {
        siteData.userPoems.unshift(newPoem);
        writeStorage(STORAGE_KEYS.siteData, siteData);
        writeStorage(STORAGE_KEYS.legacyPoems, siteData.userPoems);
        form.reset();
        charCount.textContent = '0 / 1200';
        showPoemFeedback(`${t('poems.successMsg')} (Saved locally — offline)`, false);
        showToast('Saved locally (offline)', 'offline');
        renderWall();
      }
    });

    addBtn.addEventListener('click', () => {
      if (!canEditPoems()) return;
      openItemEditor({
        kicker: 'Poem Showcase',
        title: 'Submit New Poem',
        fields: isFullAdmin() ? poemAdminFields : poemEditorFields,
        initialValues: { approved: true, featured: false },
        skipSiteSave: true,
        onSubmit: async (vals) => {
          const newPoem = {
            id: `user-${Date.now()}`,
            title: vals.title,
            author: vals.author,
            language: vals.language,
            body: vals.body,
            isUser: true,
            featured: isFullAdmin() ? Boolean(vals.featured) : false,
            approved: isFullAdmin() ? vals.approved !== false : true
          };
          const prevUserPoems = deepClone(siteData.userPoems);
          siteData.userPoems.unshift(newPoem);
          const result = await saveToCloud({ showFeedback: true });

          if (result.ok) {
            showPoemFeedback(t('poems.successMsg'), false);
            renderWall();
          } else {
            siteData.userPoems = prevUserPoems;
            const errText = result.status
              ? `Unable to publish (${result.status}): ${result.error}`
              : `Unable to publish (Network/CORS): ${result.error}`;
            showPoemFeedback(errText, true);
            renderWall();
          }
        }
      });
    });

    refreshPoems = () => {
      clearErrors();
      renderWall();
    };
    renderWall();
  }

  function initThoughts() {
    const grid = document.getElementById('thoughts-grid');
    const addBtn = document.getElementById('add-thought-btn');

    const thoughtFields = [
      {
        name: 'type',
        label: 'Card Style',
        type: 'select',
        options: [
          { value: 'note', label: 'Reflection / Essay Card' },
          { value: 'quote', label: 'Highlighted Quote Card' },
          { value: 'lead', label: 'Lead Feature Essay (Wide)' }
        ]
      },
      { name: 'tag', label: 'Tag Label', required: true },
      { name: 'readTime', label: 'Reading Time (Optional)' },
      { name: 'title', label: 'Title (Leave blank for quote cards)' },
      { name: 'excerpt', label: 'Main Text / Quote', type: 'textarea', rows: 3, required: true },
      { name: 'extra1', label: 'Expanded Note / Sub-note (Optional)', type: 'textarea', rows: 2 },
      { name: 'extra2', label: 'Expanded Note Paragraph 2 (Optional)', type: 'textarea', rows: 2 },
      { name: 'byline', label: 'Byline / Author (Optional)' }
    ];

    function render() {
      const thoughts = getLocaleData().thoughts;
      grid.innerHTML = '';

      thoughts.forEach((item, idx) => {
        const card = document.createElement('article');

        if (item.type === 'quote') {
          card.className = 'thought-card thought-quote-card card';
          const tag = document.createElement('span');
          tag.className = 'tag';
          tag.textContent = item.tag;

          const bq = document.createElement('blockquote');
          bq.className = 'editorial-quote';
          bq.textContent = item.excerpt;

          const note = document.createElement('p');
          note.className = 'quote-note';
          note.textContent = item.extra1 || item.byline || '';

          card.append(tag, bq, note);
        } else {
          const isLead = item.type === 'lead';
          card.className = `thought-card${isLead ? ' thought-feature' : ''} card`;

          const metaRow = document.createElement('div');
          metaRow.className = 'card-meta-row';
          const tag = document.createElement('span');
          tag.className = isLead ? 'tag tag-accent' : 'tag';
          tag.textContent = item.tag;
          const time = document.createElement('span');
          time.className = 'meta-lang';
          time.textContent = item.readTime || '';
          metaRow.append(tag, time);

          const heading = document.createElement('h3');
          heading.className = isLead ? 'thought-title' : 'thought-subtitle';
          heading.textContent = item.title;

          const excerpt = document.createElement('p');
          excerpt.className = 'thought-excerpt';
          excerpt.textContent = item.excerpt;

          card.append(metaRow, heading, excerpt);

          if (item.extra1 || item.extra2) {
            const expanded = document.createElement('div');
            expanded.className = 'thought-expanded';
            expanded.hidden = true;
            if (item.extra1) {
              const p1 = document.createElement('p');
              p1.textContent = item.extra1;
              expanded.appendChild(p1);
            }
            if (item.extra2) {
              const p2 = document.createElement('p');
              p2.textContent = item.extra2;
              expanded.appendChild(p2);
            }

            const footer = document.createElement('div');
            footer.className = 'thought-footer';
            const byline = document.createElement('span');
            byline.className = 'thought-byline';
            byline.textContent = item.byline || '';

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = 'btn-link';
            toggleBtn.textContent = t('thoughts.readMore');
            toggleBtn.setAttribute('aria-expanded', 'false');
            toggleBtn.addEventListener('click', () => {
              const isHidden = expanded.hidden;
              expanded.hidden = !isHidden;
              toggleBtn.setAttribute('aria-expanded', String(isHidden));
              toggleBtn.textContent = isHidden ? t('thoughts.readLess') : t('thoughts.readMore');
            });

            footer.append(byline, toggleBtn);
            card.append(expanded, footer);
          } else {
            const byline = document.createElement('span');
            byline.className = 'thought-byline';
            byline.textContent = item.byline || '';
            card.appendChild(byline);
          }
        }

        if (canEditBooks()) {
          const adminBar = document.createElement('div');
          adminBar.className = 'admin-card-actions admin-only editor-books-only';

          const eBtn = document.createElement('button');
          eBtn.type = 'button';
          eBtn.className = 'admin-btn';
          eBtn.textContent = 'Edit';
          eBtn.addEventListener('click', () => {
            openItemEditor({
              kicker: `Thoughts & Essays (${currentLang})`,
              title: 'Edit Reflection',
              fields: thoughtFields,
              initialValues: item,
              onSubmit: (vals) => {
                thoughts[idx] = { ...item, ...vals };
                render();
              }
            });
          });

          const dBtn = document.createElement('button');
          dBtn.type = 'button';
          dBtn.className = 'admin-btn admin-btn-danger';
          dBtn.textContent = 'Delete';
          dBtn.addEventListener('click', () => {
            if (!confirm('Delete this reflection?')) return;
            thoughts.splice(idx, 1);
            persistSiteData('Reflection deleted');
            render();
          });

          adminBar.append(eBtn, dBtn);
          card.appendChild(adminBar);
        }

        grid.appendChild(card);
      });
    }

    addBtn.addEventListener('click', () => {
      openItemEditor({
        kicker: `Thoughts & Essays (${currentLang})`,
        title: 'Add Reflection / Quote',
        fields: thoughtFields,
        initialValues: { type: 'note', tag: 'Reflection', readTime: '2 min read' },
        onSubmit: (vals) => {
          getLocaleData().thoughts.push({ id: `th-${Date.now()}`, ...vals });
          render();
        }
      });
    });

    refreshThoughts = render;
    render();
  }

  function initLibrary() {
    const scoreEl = document.getElementById('quiz-score');
    const progressEl = document.getElementById('quiz-progress');
    const questionEl = document.getElementById('quiz-question');
    const optionsEl = document.getElementById('quiz-options');
    const explanationEl = document.getElementById('quiz-explanation');
    const nextBtn = document.getElementById('quiz-next');
    const resetBtn = document.getElementById('quiz-reset');

    const quoteEl = document.getElementById('generator-quote');
    const authorEl = document.getElementById('generator-quote-author');
    const bookEl = document.getElementById('generator-book');
    const generateBtn = document.getElementById('generate-btn');

    const addQuizBtn = document.getElementById('add-quiz-btn');
    const editQuizBtn = document.getElementById('edit-quiz-btn');
    const delQuizBtn = document.getElementById('delete-quiz-btn');
    const addPairBtn = document.getElementById('add-pairing-btn');
    const editPairBtn = document.getElementById('edit-pairing-btn');
    const delPairBtn = document.getElementById('delete-pairing-btn');

    let qIndex = 0;
    let score = 0;
    let answeredCount = 0;
    let hasAnsweredCurrent = false;
    let quizFinished = false;
    let pairingIdx = 0;

    function renderQuiz() {
      const questions = getLocaleData().quiz;
      scoreEl.textContent = `${t('library.scorePrefix')} ${score} / ${answeredCount}`;

      if (!questions.length) {
        progressEl.textContent = '0 / 0';
        questionEl.textContent = 'No quiz questions yet.';
        optionsEl.innerHTML = '';
        explanationEl.textContent = '';
        nextBtn.disabled = true;
        return;
      }

      qIndex = Math.max(0, Math.min(qIndex, questions.length - 1));

      if (quizFinished) {
        progressEl.textContent = t('library.quizDoneTitle');
        questionEl.textContent = t('library.quizDoneScore')
          .replace('{score}', String(score))
          .replace('{total}', String(questions.length));
        optionsEl.innerHTML = '';
        explanationEl.textContent = score >= 4 ? t('library.quizHigh') : t('library.quizLow');
        nextBtn.textContent = t('library.quizFinish');
        nextBtn.disabled = true;
        return;
      }

      const q = questions[qIndex];
      hasAnsweredCurrent = false;
      nextBtn.disabled = true;
      nextBtn.textContent = t('library.quizNext');
      explanationEl.textContent = '';

      progressEl.textContent = `${t('library.questionWord')} ${qIndex + 1} / ${questions.length}`;
      questionEl.textContent = q.question;
      optionsEl.innerHTML = '';

      q.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        btn.textContent = opt;

        btn.addEventListener('click', () => {
          if (hasAnsweredCurrent) return;
          hasAnsweredCurrent = true;
          answeredCount += 1;

          const allBtns = optionsEl.querySelectorAll('.quiz-option');
          allBtns.forEach((b, bIdx) => {
            b.disabled = true;
            if (bIdx === q.correct) b.classList.add('is-correct');
          });

          if (idx === q.correct) {
            score += 1;
            explanationEl.textContent = `${t('library.correctPrefix')} ${q.explanation}`;
          } else {
            btn.classList.add('is-wrong');
            explanationEl.textContent = `${t('library.wrongPrefix')} ${q.explanation}`;
          }

          scoreEl.textContent = `${t('library.scorePrefix')} ${score} / ${answeredCount}`;
          nextBtn.textContent =
            qIndex === questions.length - 1 ? t('library.quizFinish') : t('library.quizNext');
          nextBtn.disabled = false;
        });

        optionsEl.appendChild(btn);
      });
    }

    function renderPairing() {
      const pairings = getLocaleData().pairings;
      if (!pairings.length) {
        quoteEl.textContent = 'No pairings yet.';
        authorEl.textContent = '';
        bookEl.textContent = '';
        return;
      }
      pairingIdx = pairingIdx % pairings.length;
      const item = pairings[pairingIdx];
      quoteEl.textContent = item.quote;
      authorEl.textContent = `— ${item.author}`;
      bookEl.textContent = item.book;
    }

    nextBtn.addEventListener('click', () => {
      const len = getLocaleData().quiz.length;
      if (qIndex < len - 1) {
        qIndex += 1;
      } else {
        quizFinished = true;
      }
      renderQuiz();
    });

    resetBtn.addEventListener('click', () => {
      qIndex = 0;
      score = 0;
      answeredCount = 0;
      quizFinished = false;
      renderQuiz();
    });

    generateBtn.addEventListener('click', () => {
      const pairings = getLocaleData().pairings;
      if (!pairings.length) return;
      let nextIdx = Math.floor(Math.random() * pairings.length);
      if (nextIdx === pairingIdx && pairings.length > 1) {
        nextIdx = (pairingIdx + 1) % pairings.length;
      }
      pairingIdx = nextIdx;
      renderPairing();
    });

    const quizFields = [
      { name: 'question', label: 'Question', type: 'textarea', rows: 2, required: true },
      { name: 'opt0', label: 'Option 1', required: true },
      { name: 'opt1', label: 'Option 2', required: true },
      { name: 'opt2', label: 'Option 3', required: true },
      { name: 'opt3', label: 'Option 4', required: true },
      {
        name: 'correct',
        label: 'Correct Answer',
        type: 'select',
        options: [
          { value: '0', label: 'Option 1' },
          { value: '1', label: 'Option 2' },
          { value: '2', label: 'Option 3' },
          { value: '3', label: 'Option 4' }
        ]
      },
      { name: 'explanation', label: 'Explanation', type: 'textarea', rows: 2, required: true }
    ];

    addQuizBtn.addEventListener('click', () => {
      openItemEditor({
        kicker: `Quiz (${currentLang})`,
        title: 'Add Quiz Question',
        fields: quizFields,
        initialValues: { correct: '0' },
        onSubmit: (vals) => {
          getLocaleData().quiz.push({
            question: vals.question,
            options: [vals.opt0, vals.opt1, vals.opt2, vals.opt3],
            correct: Number(vals.correct),
            explanation: vals.explanation
          });
          quizFinished = false;
          qIndex = getLocaleData().quiz.length - 1;
          renderQuiz();
        }
      });
    });

    editQuizBtn.addEventListener('click', () => {
      const questions = getLocaleData().quiz;
      if (!questions.length) return;
      const cur = questions[qIndex];
      openItemEditor({
        kicker: `Quiz (${currentLang})`,
        title: 'Edit Quiz Question',
        fields: quizFields,
        initialValues: {
          question: cur.question,
          opt0: cur.options[0],
          opt1: cur.options[1],
          opt2: cur.options[2],
          opt3: cur.options[3],
          correct: String(cur.correct),
          explanation: cur.explanation
        },
        onSubmit: (vals) => {
          questions[qIndex] = {
            question: vals.question,
            options: [vals.opt0, vals.opt1, vals.opt2, vals.opt3],
            correct: Number(vals.correct),
            explanation: vals.explanation
          };
          renderQuiz();
        }
      });
    });

    delQuizBtn.addEventListener('click', () => {
      const questions = getLocaleData().quiz;
      if (!questions.length) return;
      if (!confirm('Delete this quiz question?')) return;
      questions.splice(qIndex, 1);
      qIndex = Math.max(0, qIndex - 1);
      persistSiteData('Question deleted');
      renderQuiz();
    });

    const pairingFields = [
      { name: 'quote', label: 'Quote', type: 'textarea', rows: 2, required: true },
      { name: 'author', label: 'Author', required: true },
      { name: 'book', label: 'Paired Book Title & Author', required: true }
    ];

    addPairBtn.addEventListener('click', () => {
      openItemEditor({
        kicker: `Serendipity Desk (${currentLang})`,
        title: 'Add Book & Quote Pairing',
        fields: pairingFields,
        onSubmit: (vals) => {
          getLocaleData().pairings.push(vals);
          pairingIdx = getLocaleData().pairings.length - 1;
          renderPairing();
        }
      });
    });

    editPairBtn.addEventListener('click', () => {
      const pairings = getLocaleData().pairings;
      if (!pairings.length) return;
      openItemEditor({
        kicker: `Serendipity Desk (${currentLang})`,
        title: 'Edit Pairing',
        fields: pairingFields,
        initialValues: pairings[pairingIdx],
        onSubmit: (vals) => {
          pairings[pairingIdx] = vals;
          renderPairing();
        }
      });
    });

    delPairBtn.addEventListener('click', () => {
      const pairings = getLocaleData().pairings;
      if (!pairings.length) return;
      if (!confirm('Delete this pairing?')) return;
      pairings.splice(pairingIdx, 1);
      pairingIdx = 0;
      persistSiteData('Pairing deleted');
      renderPairing();
    });

    refreshLibrary = () => {
      renderQuiz();
      renderPairing();
    };

    renderQuiz();
    renderPairing();
  }

  function initGallery() {
    const grid = document.getElementById('gallery-grid');
    const lightbox = document.getElementById('lightbox');
    const backdrop = document.getElementById('lightbox-backdrop');
    const closeBtn = document.getElementById('lightbox-close');
    const artEl = document.getElementById('lightbox-art');
    const tagEl = document.getElementById('lightbox-tag');
    const titleEl = document.getElementById('lightbox-title');
    const descEl = document.getElementById('lightbox-desc');
    const counterEl = document.getElementById('lightbox-counter');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const addBtn = document.getElementById('add-photo-btn');

    let currentIndex = 0;

    const photoFields = [
      { name: 'title', label: 'Photo Title', required: true },
      { name: 'location', label: 'Location / Subtitle', required: true },
      { name: 'tag', label: 'Category Tag', required: true },
      { name: 'imageUrl', label: 'Photo (Paste Image URL or Upload from Computer)', type: 'image', placeholder: 'https://...' },
      { name: 'desc', label: 'Description', type: 'textarea', rows: 3, required: true },
      { name: 'wide', label: 'Wide Bento Span (Desktop)', type: 'checkbox' }
    ];

    function renderEmptyFrame(container, meta) {
      container.innerHTML = '';
      const empty = document.createElement('div');
      empty.className = 'gallery-empty-frame';

      const tag = document.createElement('span');
      tag.className = 'gallery-empty-tag';
      tag.textContent = meta.tag || 'Archive';

      const title = document.createElement('span');
      title.className = 'gallery-empty-title';
      title.textContent = meta.title;

      const hint = document.createElement('span');
      hint.className = 'gallery-empty-hint';
      hint.textContent = meta.location || 'Photograph slot';

      empty.append(tag, title, hint);
      container.appendChild(empty);
    }

    function renderPlateVisual(container, meta) {
      container.innerHTML = '';
      const imgSrc = getPlateImageSrc(meta);
      if (imgSrc) {
        const img = document.createElement('img');
        img.alt = meta.title || 'Gallery photo';
        img.decoding = 'async';
        img.onerror = () => renderEmptyFrame(container, meta);
        img.src = imgSrc;
        container.appendChild(img);
      } else {
        renderEmptyFrame(container, meta);
      }
    }

    function updateLightboxContent() {
      const plates = getLocaleData().plates;
      if (!plates.length) return;
      currentIndex = (currentIndex + plates.length) % plates.length;
      const meta = plates[currentIndex];
      renderPlateVisual(artEl, meta);
      tagEl.textContent = `${meta.tag} · ${meta.location}`;
      titleEl.textContent = meta.title;
      descEl.textContent = meta.desc;
      counterEl.textContent = `${currentIndex + 1} / ${plates.length}`;
    }

    function openLightbox(index) {
      const plates = getLocaleData().plates;
      if (!plates.length) return;
      currentIndex = (index + plates.length) % plates.length;
      updateLightboxContent();
      lightbox.hidden = false;
      closeBtn.focus();
    }

    function closeLightbox() {
      lightbox.hidden = true;
    }

    function renderGrid() {
      const plates = getLocaleData().plates;
      grid.innerHTML = '';

      plates.forEach((meta, idx) => {
        const figure = document.createElement('figure');
        figure.className = `gallery-item card${meta.wide ? ' is-wide' : ''}`;
        figure.tabIndex = 0;
        figure.setAttribute('role', 'button');
        figure.setAttribute('aria-label', meta.title);

        const frame = document.createElement('div');
        frame.className = 'gallery-frame';
        renderPlateVisual(frame, meta);

        const caption = document.createElement('figcaption');
        caption.className = 'gallery-caption';

        const title = document.createElement('span');
        title.className = 'gallery-title';
        title.textContent = meta.title;

        const loc = document.createElement('span');
        loc.className = 'gallery-loc';
        loc.textContent = meta.location;

        caption.append(title, loc);
        figure.append(frame, caption);

        if (canEditBooks()) {
          const adminBar = document.createElement('div');
          adminBar.className = 'admin-card-actions admin-only editor-books-only';
          adminBar.style.padding = '0.55rem 1.15rem 0.9rem';
          adminBar.style.marginTop = '0';

          const targetId = meta.id;

          const eBtn = document.createElement('button');
          eBtn.type = 'button';
          eBtn.className = 'admin-btn';
          eBtn.textContent = 'Edit';
          eBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const currentPlates = getLocaleData().plates;
            const liveIdx = findPlateIndex(currentPlates, targetId, idx);
            const targetMeta = liveIdx !== -1 ? currentPlates[liveIdx] : meta;
            openItemEditor({
              kicker: `Photo Gallery (${currentLang})`,
              title: 'Edit Gallery Photo',
              fields: photoFields,
              initialValues: { ...targetMeta, imageUrl: getPlateImageSrc(targetMeta) },
              onSubmit: (vals) => {
                const platesNow = getLocaleData().plates;
                const matchIdx = findPlateIndex(platesNow, targetId, idx);
                if (matchIdx === -1) {
                  return { ok: false, error: 'Photo entry could not be found.' };
                }
                const existing = platesNow[matchIdx];
                platesNow[matchIdx] = normalizePlateItem(
                  { ...existing, ...vals },
                  (existing && existing.id) || targetId || createPhotoId()
                );
                renderGrid();
              }
            });
          });

          const dBtn = document.createElement('button');
          dBtn.type = 'button';
          dBtn.className = 'admin-btn admin-btn-danger';
          dBtn.textContent = 'Delete';
          dBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (!confirm('Delete this gallery entry?')) return;
            const platesNow = getLocaleData().plates;
            const matchIdx = findPlateIndex(platesNow, targetId, idx);
            if (matchIdx === -1) return;
            const prevPlates = deepClone(platesNow);
            platesNow.splice(matchIdx, 1);
            if (!platesNow.length && !lightbox.hidden) {
              closeLightbox();
            }
            renderGrid();
            const res = await persistSiteData('Photo deleted');
            if (isLoggedIn() && (!res || !res.ok)) {
              getLocaleData().plates = prevPlates;
              writeStorage(STORAGE_KEYS.siteData, siteData);
            }
            renderGrid();
          });

          adminBar.append(eBtn, dBtn);
          figure.appendChild(adminBar);
        }

        figure.addEventListener('click', () => openLightbox(idx));
        figure.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openLightbox(idx);
          }
        });

        grid.appendChild(figure);
      });

      if (!lightbox.hidden) {
        updateLightboxContent();
      }
    }

    addBtn.addEventListener('click', () => {
      openItemEditor({
        kicker: `Photo Gallery (${currentLang})`,
        title: 'Add Gallery Photo',
        fields: photoFields,
        initialValues: { tag: 'Archive', wide: false },
        onSubmit: (vals) => {
          getLocaleData().plates.push(normalizePlateItem(vals, createPhotoId()));
          renderGrid();
        }
      });
    });

    closeBtn.addEventListener('click', closeLightbox);
    backdrop.addEventListener('click', closeLightbox);
    prevBtn.addEventListener('click', () => openLightbox(currentIndex - 1));
    nextBtn.addEventListener('click', () => openLightbox(currentIndex + 1));

    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') openLightbox(currentIndex - 1);
      if (e.key === 'ArrowRight') openLightbox(currentIndex + 1);
    });

    refreshGallery = renderGrid;
    renderGrid();
  }

  /* --------------------------------------------------------------------------
     Inline Editing & Admin Mode Lifecycle
     -------------------------------------------------------------------------- */
  function applyBrandLogo() {
    const brandLink = document.getElementById('site-brand');
    const logoImg = document.getElementById('brand-logo-img');
    const brandMark = document.getElementById('brand-mark');
    const brandTextWrap = document.getElementById('brand-text');
    const brandName = document.getElementById('brand-name');
    const brandSub = document.getElementById('brand-sub');
    if (!brandLink || !brandName || !brandSub) return;

    const customLogo = siteData.logo;
    if (customLogo && typeof customLogo === 'object') {
      const hasImage = Boolean(customLogo.imageUrl);
      const textVal = typeof customLogo.text === 'string' ? customLogo.text.trim() : '';
      const taglineVal = typeof customLogo.tagline === 'string' ? customLogo.tagline.trim() : '';

      if (hasImage && logoImg && brandMark) {
        logoImg.src = customLogo.imageUrl;
        logoImg.alt = textVal || 'Site logo';
        logoImg.hidden = false;
        brandMark.hidden = true;

        const showText = customLogo.showTextWithImage !== false && Boolean(textVal || taglineVal);
        if (brandTextWrap) brandTextWrap.hidden = !showText;
        brandName.hidden = !textVal;
        brandName.textContent = textVal;
        brandSub.hidden = !taglineVal;
        brandSub.textContent = taglineVal;
      } else {
        if (logoImg) logoImg.hidden = true;
        if (brandMark) brandMark.hidden = false;
        if (brandTextWrap) brandTextWrap.hidden = false;
        brandName.hidden = false;
        brandName.textContent = textVal || t('brand.name');
        brandSub.hidden = !taglineVal;
        brandSub.textContent = taglineVal;
      }
    } else {
      if (logoImg) logoImg.hidden = true;
      if (brandMark) brandMark.hidden = false;
      if (brandTextWrap) brandTextWrap.hidden = false;
      brandName.hidden = false;
      brandName.textContent = t('brand.name');
      brandSub.hidden = false;
      brandSub.textContent = t('brand.sub');
    }

    if (isFullAdmin()) {
      brandLink.title = 'Click to edit header logo';
    } else {
      brandLink.removeAttribute('title');
    }
  }

  function syncInlineEditableState() {
    document.body.classList.toggle('is-cms-logged-in', isLoggedIn());
    document.body.classList.toggle('is-admin', isFullAdmin());
    document.body.classList.toggle('can-edit-all-sections', canEditCurrentLanguageSections());
    document.body.classList.toggle('is-editor-user1', currentRole === 'user1');
    document.body.classList.toggle('can-edit-poems', canEditPoems());

    applyBrandLogo();

    const toolbar = document.getElementById('admin-toolbar');
    const roleBadge = document.getElementById('admin-role-badge');
    if (toolbar) toolbar.hidden = !isLoggedIn();

    if (roleBadge) {
      if (currentRole === 'admin') {
        roleBadge.innerHTML = `Edit Mode Active (<strong id="admin-lang-badge">${currentLang}</strong>)`;
      } else if (currentRole === 'user1') {
        roleBadge.innerHTML = `Editor Mode: user1 (Section 03: പുസ്തകങ്ങളും വായനാമുറിയും only) · <strong id="admin-lang-badge">${currentLang}</strong>`;
      } else if (currentRole === 'sreegovind') {
        roleBadge.textContent = 'Editor Mode: Sreegovind (Hindi only)';
        setSaveStatus(currentLang === 'hi' ? 'Editing hi' : 'Read-only (switch to Hindi to edit)');
      } else if (currentRole === 'gayathri') {
        roleBadge.textContent = 'Editor Mode: Gayathri (English only)';
        setSaveStatus(currentLang === 'en' ? 'Editing en' : 'Read-only (switch to English to edit)');
      }
    }

    document.querySelectorAll('[data-editable-key]').forEach((el) => {
      if (canEditElement(el)) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'true');
      } else {
        el.removeAttribute('contenteditable');
        el.removeAttribute('spellcheck');
      }
    });
  }

  function initInlineEditing() {
    document.querySelectorAll('[data-editable-key]').forEach((el) => {
      el.addEventListener('input', () => {
        if (!canEditElement(el)) return;
        const key = el.dataset.editableKey;
        siteData.locales[currentLang].ui[key] = el.textContent;
        setSaveStatus('Unsaved edits');
      });

      el.addEventListener('keydown', (e) => {
        if (!canEditElement(el)) return;
        if (e.key === 'Enter' && el.tagName !== 'P') {
          e.preventDefault();
          el.blur();
        }
      });
    });
  }

  function initAdminControls() {
    const openBtn = document.getElementById('admin-open-btn');
    const loginForm = document.getElementById('admin-login-form');
    const userInput = document.getElementById('admin-username-input');
    const pwInput = document.getElementById('admin-password-input');
    const loginErr = document.getElementById('admin-login-error');

    const itemForm = document.getElementById('admin-item-form');
    const saveBtn = document.getElementById('admin-save-btn');
    const exportBtn = document.getElementById('admin-export-btn');
    const importBtn = document.getElementById('admin-import-btn');
    const importInput = document.getElementById('admin-import-input');
    const resetBtn = document.getElementById('admin-reset-btn');
    const logoutBtn = document.getElementById('admin-logout-btn');

    const brandLink = document.getElementById('site-brand');
    if (brandLink) {
      brandLink.addEventListener('click', (e) => {
        if (!isFullAdmin()) return;
        e.preventDefault();
        const curLogo = siteData.logo || {};
        openItemEditor({
          kicker: 'Admin Brand Settings',
          title: 'Edit Header Logo',
          fields: [
            { name: 'text', label: 'Logo Text (default: MaFolio)', placeholder: 'MaFolio' },
            { name: 'tagline', label: 'Optional Tagline Underneath (e.g. മ.com)', placeholder: 'Leave blank to hide tagline' },
            { name: 'imageUrl', label: 'Optional Logo Image URL or Upload', type: 'image', placeholder: 'https://...' },
            { name: 'showTextWithImage', label: 'Show logo text alongside image (if image is set)', type: 'checkbox' }
          ],
          initialValues: {
            text: typeof curLogo.text === 'string' ? curLogo.text : t('brand.name'),
            tagline: typeof curLogo.tagline === 'string' ? curLogo.tagline : t('brand.sub'),
            imageUrl: curLogo.imageUrl || '',
            showTextWithImage: curLogo.showTextWithImage !== false
          },
          onSubmit: (vals) => {
            siteData.logo = {
              text: vals.text,
              tagline: vals.tagline,
              imageUrl: vals.imageUrl,
              showTextWithImage: Boolean(vals.showTextWithImage)
            };
            applyBrandLogo();
          }
        });
      });
    }

    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => closeModal(el.dataset.closeModal));
    });

    openBtn.addEventListener('click', () => {
      if (isLoggedIn()) {
        document.getElementById('admin-toolbar').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      loginErr.textContent = '';
      userInput.value = '';
      pwInput.value = '';
      openModal('admin-login-modal');
      userInput.focus();
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = userInput.value.trim();
      const password = pwInput.value;
      loginErr.textContent = '';

      let authenticatedRole = null;
      let receivedToken = null;

      const base = getApiBase();
      if (!isPlaceholderApiBase()) {
        const endpoint = `${base}/api/login`;
        try {
          const res = await fetchWithTimeout(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          });
          const json = await res.json().catch(() => null);
          if (res.ok && json && json.ok && VALID_ROLES.includes(json.role)) {
            authenticatedRole = json.role;
            receivedToken = json.token || null;
          } else if (res.status === 401 || (json && json.ok === false)) {
            console.error('[MaFolio /api/login failed]', {
              url: endpoint,
              status: res.status,
              error: (json && json.error) || res.statusText
            });
            loginErr.textContent = 'Invalid username or password. Please try again.';
            pwInput.focus();
            return;
          } else {
            console.error('[MaFolio /api/login failed]', {
              url: endpoint,
              status: res.status,
              statusText: res.statusText
            });
          }
        } catch (err) {
          console.error('[MaFolio /api/login network error]', {
            url: endpoint,
            name: err && err.name,
            message: (err && err.message) || String(err)
          });
        }
      } else {
        console.warn(`[MaFolio /api/login] API_BASE is placeholder "${base}"; authenticating locally.`);
      }

      if (!authenticatedRole) {
        if (Object.prototype.hasOwnProperty.call(ROLE_CREDENTIALS, username) && ROLE_CREDENTIALS[username] === password) {
          authenticatedRole = username;
        }
      }

      if (authenticatedRole) {
        currentRole = authenticatedRole;
        authToken = receivedToken;
        try {
          sessionStorage.setItem(STORAGE_KEYS.roleSession, currentRole);
          if (authToken) {
            sessionStorage.setItem(STORAGE_KEYS.authToken, authToken);
          } else {
            sessionStorage.removeItem(STORAGE_KEYS.authToken);
          }
        } catch {
          // Ignore session storage errors
        }
        closeModal('admin-login-modal');

        // Auto-switch language for language-scoped editors
        let targetLang = currentLang;
        if (currentRole === 'sreegovind') targetLang = 'hi';
        if (currentRole === 'gayathri') targetLang = 'en';

        applyLanguage(targetLang);
        if (currentRole === 'admin') setSaveStatus('Admin unlocked');
        else if (currentRole === 'user1') setSaveStatus('user1 unlocked');
      } else {
        loginErr.textContent = 'Invalid username or password. Please try again.';
        pwInput.focus();
      }
    });

    itemForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!activeModalSubmit) return;

      const itemErrorEl = document.getElementById('admin-item-error');
      const submitBtnEl = document.getElementById('admin-item-submit-btn');

      if (itemForm.dataset.imageProcessing === 'true') {
        if (itemErrorEl) itemErrorEl.textContent = 'Please wait for the photo to finish compressing.';
        return;
      }

      if (itemErrorEl) itemErrorEl.textContent = '';

      const values = {};
      Array.from(itemForm.elements).forEach((el) => {
        if (!el.name) return;
        values[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim();
      });

      if (submitBtnEl) {
        submitBtnEl.disabled = true;
        submitBtnEl.textContent = 'Saving...';
      }

      try {
        const result = await activeModalSubmit(values);
        if (result && result.ok === false) {
          if (itemErrorEl) {
            itemErrorEl.textContent = result.error || 'Could not save changes to cloud database.';
          }
          return;
        }
        activeModalSubmit = null;
        closeModal('admin-item-modal');
      } catch (err) {
        if (itemErrorEl) {
          itemErrorEl.textContent = (err && err.message) || 'Could not save changes.';
        }
      } finally {
        if (submitBtnEl) {
          submitBtnEl.disabled = false;
          submitBtnEl.textContent = 'Apply Changes';
        }
      }
    });

    saveBtn.addEventListener('click', async () => {
      if (!isLoggedIn()) return;
      document.querySelectorAll('[data-editable-key]').forEach((el) => {
        if (!canEditElement(el)) return;
        const key = el.dataset.editableKey;
        siteData.locales[currentLang].ui[key] = el.textContent;
      });
      writeStorage(STORAGE_KEYS.siteData, siteData);
      writeStorage(STORAGE_KEYS.legacyPoems, siteData.userPoems);
      setSaveStatus('Saving...');
      await saveToCloud({ showFeedback: true });
    });

    exportBtn.addEventListener('click', () => {
      if (!isFullAdmin()) return;
      const jsonStr = JSON.stringify(siteData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'site-data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setSaveStatus('Exported site-data.json');
    });

    importBtn.addEventListener('click', () => {
      if (!isFullAdmin()) return;
      importInput.value = '';
      importInput.click();
    });

    importInput.addEventListener('change', (e) => {
      if (!isFullAdmin()) return;
      const file = e.target.files && e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!parsed || typeof parsed !== 'object' || !parsed.locales) {
            alert('Invalid site-data.json structure.');
            return;
          }
          siteData = parsed;
          persistSiteData('Imported JSON!');
          applyLanguage(currentLang);
        } catch {
          alert('Could not parse JSON file.');
        }
      };
      reader.readAsText(file);
    });

    resetBtn.addEventListener('click', async () => {
      if (!isFullAdmin()) return;
      if (!confirm('Reset all content across all 5 languages and poems back to template defaults?')) {
        return;
      }
      try {
        localStorage.removeItem(STORAGE_KEYS.siteData);
        localStorage.removeItem(STORAGE_KEYS.legacyPoems);
      } catch {
        // Ignore storage errors
      }
      siteData = buildDefaultSiteData();
      applyLanguage(currentLang);
      await saveToCloud({ reset: true, showFeedback: true });
    });

    logoutBtn.addEventListener('click', () => {
      currentRole = null;
      authToken = null;
      try {
        sessionStorage.removeItem(STORAGE_KEYS.roleSession);
        sessionStorage.removeItem(STORAGE_KEYS.authToken);
      } catch {
        // Ignore session storage errors
      }
      applyLanguage(currentLang);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal('admin-login-modal');
        closeModal('admin-item-modal');
        closeModal('mafolio-app-modal');
      }
    });
  }

  /* --------------------------------------------------------------------------
     Mini Language Apps (Jargon Translator, Poem Validator, Word Roots)
     -------------------------------------------------------------------------- */
  function runLocalMafolioAppMock(appType, rawText, lang = DEFAULT_LANG) {
    const text = String(rawText || '').trim();
    const activeLang = VALID_LANGS.includes(lang) ? lang : DEFAULT_LANG;

    const mockStrings = {
      ml: {
        jargonHeading: 'ലളിതവും സൗഹൃദപരവുമായ രൂപം:',
        jargonBulletsTitle: '3 ചെറു കുറിപ്പുകൾ:',
        jargonB1: (w, s) => `• വ്യക്തമായ ഭാഷ: കടുപ്പമുള്ള വാക്കുകൾ ലളിതമാക്കി (${w} -> ${s} വാക്കുകൾ).`,
        jargonB2: '• പ്രധാന കാര്യം: വായനക്കാരൻ ചെയ്യേണ്ട പ്രധാന കാര്യം വ്യക്തമായി കാണിക്കുന്നു.',
        jargonB3: '• ശൈലി: സൗമ്യവും നേരിട്ടുള്ളതുമായ സംസാരരീതി.',
        poemHeading: 'സൗമ്യമായ കവിതാ പരിശോധന:',
        poemIntro: 'നിങ്ങളുടെ വരികൾക്ക് മനോഹരമായ താളവും വ്യക്തതയുമുണ്ട്.',
        poemGrammarCap: '• വ്യാകരണ കുറിപ്പ്: വരിയിലെ ചെറിയ "i" വലിയ അക്ഷരം "I" ആക്കാവുന്നതാണ് (ശൈലിയായി ഉപയോഗിച്ചതല്ലെങ്കിൽ).',
        poemSpellingTip: '• അക്ഷരശുദ്ധി: ചെറിയൊരു ടൈപ്പിംഗ് പിശക് ശ്രദ്ധയിൽപ്പെട്ടു ("recieve" / "untill" പോലുള്ളവ).',
        poemClean: '• വ്യാകരണവും അക്ഷരശുദ്ധിയും: വരികൾ വളരെ വൃത്തിയുള്ളതാണ്—പ്രത്യേക പിശകുകളൊന്നുമില്ല.',
        poemFlow: (n, avg) => `• താളവും ഒഴുക്കും: ${n} വരികൾ (വരിയിൽ ശരാശരി ~${avg} വാക്കുകൾ), വായിക്കാൻ സുഖമുള്ള വേഗത.`,
        poemVoice: '• കവിയുടെ ശൈലി: നിങ്ങളുടെ ഭാവനയും വാക്കുകളുടെ തനിമയും അതേപടി കാത്തുസൂക്ഷിച്ചിരിക്കുന്നു.',
        poemTip: 'സൗമ്യ നിർദ്ദേശം: ഈ കവിത ഒരിക്കൽ ഉറക്കെ വായിച്ചുനോക്കൂ—ശ്വാസം നിർത്തുന്നിടം മികച്ച വരിമുറിയാകും.',
        rootHeading: (w) => `പദവേരുകൾ: ${w}`,
        coirSummary: 'ഉത്ഭവം: മലയാളം "കയർ" (kayar) എന്ന പദത്തിൽ നിന്നാണ് ഇംഗ്ലീഷിൽ "Coir" ഉണ്ടായത്.',
        coirB1: '• ഭാഷാ യാത്ര: മലയാളം "കയർ" -> പോർച്ചുഗീസ് "cairo" -> ഇംഗ്ലീഷ് "coir" (കേരളത്തിലെ കച്ചവട പാതകളിലൂടെ).',
        coirB2: '• ഓർമ്മക്കുറിപ്പ്: "കയർ" എന്ന പദം തന്നെയാണ് ഇംഗ്ലീഷിൽ "coir" ആയി മാറിയത്.',
        saudadeSummary: 'ഉത്ഭവം: ലാറ്റിൻ "solitas" (ഏകാന്തത) എന്നതിൽ നിന്ന് പോർച്ചുഗീസ് "Saudade" ഉണ്ടായി.',
        saudadeB1: '• അർത്ഥം: അകലെയുള്ള ഒരാളെയോ മനോഹരമായ കാലത്തെയോ കുറിച്ചുള്ള മധുരനൊമ്പരമാർന്ന ഓർമ്മ.',
        saudadeB2: '• ഓർമ്മക്കുറിപ്പ്: "Solitude" എന്ന വാക്കുമായി ബന്ധപ്പെടുത്തി "Saudade" ഓർക്കാം.',
        rootFallbackSummary: (w, fam) => `"${w}" എന്ന വാക്ക് ${fam} ഭാഷാ കുടുംബത്തിൽ നിന്നാണ് വരുന്നത്.`,
        rootFallbackB1: '• ഭാഷാ സൂചന: തലമുറകളിലൂടെ സംസാരത്തിലൂടെ രൂപപ്പെട്ട വേരുകൾ ഇതിനുണ്ട്.',
        rootFallbackB2: (w) => `• ഓർമ്മക്കുറിപ്പ്: "${w}" എന്ന് ഉറക്കെ പറഞ്ഞ് ഒരു ചെറിയ ദൃശ്യം മനസ്സിൽ കാണൂ.`
      },
      en: {
        jargonHeading: 'Friendly Plain English:',
        jargonBulletsTitle: '3-Bullet Summary:',
        jargonB1: (w, s) => `• Clearer words: Trimmed stiff phrasing into warm everyday English (${w} -> ${s} words).`,
        jargonB2: '• Main action: Keeps focus on the exact step and timing the reader needs.',
        jargonB3: '• Reader tone: Polite, direct, and easy to understand on the first read.',
        poemHeading: 'Gentle Poem Review:',
        poemIntro: 'Your piece carries a warm, steady voice and reads smoothly on the page.',
        poemGrammarCap: '• Grammar note: Lowercase "i" appears in a line—capitalize to "I" unless lowercase is part of your style.',
        poemSpellingTip: '• Spelling note: Spotted a small slip (such as "recieve" or "untill") that is easy to fix.',
        poemClean: '• Grammar & spelling: Clean and natural—no distracting typos jumped out.',
        poemFlow: (n, avg) => `• Flow & pacing: ${n} ${n === 1 ? 'line' : 'lines'} (~${avg} words per line), giving a calm, readable rhythm.`,
        poemVoice: '• Voice preserved: Your imagery and personal phrasing stay completely yours.',
        poemTip: 'Gentle suggestion: Read your lines aloud once—wherever you naturally pause is usually the best spot for a line break.',
        rootHeading: (w) => `Word Roots: ${w}`,
        coirSummary: 'Origin: From Malayalam "kayar" (കയർ), meaning twisted cord or rope made from coconut husk fibers.',
        coirB1: '• Language journey: Malayalam "kayar" -> Portuguese "cairo" -> English "coir" along Kerala sea trade routes.',
        coirB2: '• Memory tip: Hear "coir" right inside Malayalam "kayar" (കയർ) — golden coconut fibers twisted into strong rope.',
        saudadeSummary: 'Origin: From Latin "solitas" (solitude), evolving into Portuguese "saudade."',
        saudadeB1: '• Meaning & story: A bittersweet, grateful longing for a person, place, or time that meant a lot to you.',
        saudadeB2: '• Memory tip: Link "saudade" with English "solitude" — a quiet, fond ache for someone far away.',
        rootFallbackSummary: (w, fam) => `"${w}" comes from the ${fam} family, shaped by everyday speakers across generations.`,
        rootFallbackB1: '• Next step: Switch USE_MOCK_MODE to false after adding your Groq API secret for deep live etymology.',
        rootFallbackB2: (w) => `• Memory tip: Say "${w}" aloud once alongside a quick mental picture from your own day.`
      },
      hi: {
        jargonHeading: 'सरल और सहज रूप:',
        jargonBulletsTitle: '3 मुख्य बिंदु:',
        jargonB1: (w, s) => `• स्पष्ट शब्द: कठिन वाक्यांशों को सरल भाषा में बदला गया (${w} -> ${s} शब्द)।`,
        jargonB2: '• मुख्य बात: पाठक के लिए जरूरी कदम और समय साफ दिखाई देता है।',
        jargonB3: '• लहज़ा: विनम्र, सीधा और पहली बार में ही समझने लायक।',
        poemHeading: 'कविता की कोमल समीक्षा:',
        poemIntro: 'आपकी पंक्तियों में एक सहज लय और साफ भावना झलकती है।',
        poemGrammarCap: '• व्याकरण संकेत: एक पंक्ति में छोटा "i" है—यदि शैली का हिस्सा न हो तो इसे "I" कर सकते हैं।',
        poemSpellingTip: '• वर्तनी संकेत: एक छोटी वर्तनी चूक ("recieve" / "untill" जैसी) दिखी जिसे सुधारा जा सकता है।',
        poemClean: '• व्याकरण और वर्तनी: रचना साफ-सुथरी और स्वाभाविक है।',
        poemFlow: (n, avg) => `• लय और प्रवाह: ${n} पंक्तियाँ (औसतन ~${avg} शब्द प्रति पंक्ति) पढ़ने में शांत प्रवाह बनाती हैं।`,
        poemVoice: '• आपकी आवाज़ सुरक्षित: आपके बिंब और कहने का अंदाज़ पूरी तरह सुरक्षित हैं।',
        poemTip: 'सौम्य सुझाव: अपनी कविता को एक बार धीरे से पढ़कर देखें—जहाँ स्वाभाविक विराम आए, वहीं पंक्ति बदलना अच्छा रहता है।',
        rootHeading: (w) => `शब्द मूल: ${w}`,
        coirSummary: 'मूल: मलयालम शब्द "कयर" (കയർ) से आया, जिसका अर्थ नारियल के रेशे से बनी रस्सी है।',
        coirB1: '• भाषा यात्रा: मलयालम "kayar" -> पुर्तगाली "cairo" -> अंग्रेज़ी "coir"।',
        coirB2: '• स्मृति सूत्र: "coir" को मलयालम "kayar" की ध्वनि से जोड़कर याद रखें।',
        saudadeSummary: 'मूल: लैटिन "solitas" (एकांत) से पुर्तगाली शब्द "Saudade" बना।',
        saudadeB1: '• अर्थ: किसी प्रिय व्यक्ति या बीते पल की मीठी, भावुक याद।',
        saudadeB2: '• स्मृति सूत्र: "Saudade" को अंग्रेज़ी शब्द "Solitude" से जोड़कर याद करें।',
        rootFallbackSummary: (w, fam) => `"${w}" शब्द ${fam} परिवार से जुड़ा प्रतीत होता है।`,
        rootFallbackB1: '• भाषा संकेत: समय के साथ बोलचाल में इसकी ध्वनि और अर्थ विकसित हुए।',
        rootFallbackB2: (w) => `• स्मृति सूत्र: "${w}" को ज़ोर से बोलकर किसी परिचित दृश्य से जोड़ें।`
      },
      de: {
        jargonHeading: 'Herzliches Alltagsdeutsch / Klartext:',
        jargonBulletsTitle: '3-Punkte-Zusammenfassung:',
        jargonB1: (w, s) => `• Klarere Worte: Steife Wendungen vereinfacht (${w} -> ${s} Wörter).`,
        jargonB2: '• Kernpunkt: Zeigt sofort, was konkret zu tun ist.',
        jargonB3: '• Tonfall: Freundlich, direkt und auf den ersten Blick verständlich.',
        poemHeading: 'Sanfte Gedicht-Rückmeldung:',
        poemIntro: 'Ihre Zeilen tragen eine ruhige, stimmige Stimme und lesen sich flüssig.',
        poemGrammarCap: '• Grammatikhinweis: Ein kleingeschriebenes „i“ kann groß („I“) geschrieben werden, sofern Kleinschreibung kein Stilmittel ist.',
        poemSpellingTip: '• Rechtschreibhinweis: Ein kleiner Tippfehler (wie „recieve“ oder „untill“) lässt sich leicht korrigieren.',
        poemClean: '• Grammatik & Rechtschreibung: Sauber und stimmig—keine störenden Fehler gefunden.',
        poemFlow: (n, avg) => `• Rhythmus & Fluss: ${n} ${n === 1 ? 'Zeile' : 'Zeilen'} (~${avg} Wörter pro Zeile) sorgen für ein ruhiges Lesetempo.`,
        poemVoice: '• Stimme bewahrt: Ihre Bilder und Ihre persönliche Sprache bleiben vollständig erhalten.',
        poemTip: 'Kleiner Tipp: Lesen Sie die Strophe einmal laut—natürliche Atempausen zeigen oft den besten Zeilenumbruch.',
        rootHeading: (w) => `Wortwurzeln: ${w}`,
        coirSummary: 'Herkunft: Vom Malayalam-Wort „kayar“ (കയർ) — gedrehte Schnur oder Seil aus Kokosfasern.',
        coirB1: '• Sprachreise: Malayalam „kayar“ -> Portugiesisch „cairo“ -> Englisch „coir“.',
        coirB2: '• Merkhilfe: Hören Sie „coir“ direkt im Wort „kayar“ — goldene Kokosfasern als Seil.',
        saudadeSummary: 'Herkunft: Aus dem Lateinischen „solitas“ (Einsamkeit) ins Portugiesische „Saudade“.',
        saudadeB1: '• Bedeutung: Eine bittersüße, dankbare Sehnsucht nach einem fernen Menschen oder Moment.',
        saudadeB2: '• Merkhilfe: Verbinden Sie „Saudade“ mit „Solitude“ (stille Sehnsucht).',
        rootFallbackSummary: (w, fam) => `„${w}“ gehört zur Familie ${fam} und trägt historisch gewachsene Wortwurzeln.`,
        rootFallbackB1: '• Sprachspur: Alltagssprache verband ältere Wurzeln mit lebendigen Klängen.',
        rootFallbackB2: (w) => `• Merkhilfe: Sprechen Sie „${w}“ einmal laut aus und verbinden Sie es mit einem klaren Bild.`
      },
      fr: {
        jargonHeading: 'Version simple et chaleureuse :',
        jargonBulletsTitle: 'Résumé en 3 points :',
        jargonB1: (w, s) => `• Mots plus clairs : Formules figées allégées (${w} -> ${s} mots).`,
        jargonB2: '• Action clé : Met en avant l’étape utile et le délai réel.',
        jargonB3: '• Ton : Poli, direct et fluide dès la première lecture.',
        poemHeading: 'Relecture douce du poème :',
        poemIntro: 'Votre texte garde une voix sincère et se lit avec naturel.',
        poemGrammarCap: '• Grammaire : Un « i » minuscule apparaît dans un vers—mettez « I » en majuscule sauf choix stylistique.',
        poemSpellingTip: '• Orthographe : Petite coquille repérée (comme « recieve » ou « untill »), facile à corriger.',
        poemClean: '• Grammaire & orthographe : Texte propre et fluide, sans faute gênante.',
        poemFlow: (n, avg) => `• Rythme : ${n} ${n === 1 ? 'vers' : 'vers'} (~${avg} mots par ligne) offrant une cadence posée.`,
        poemVoice: '• Voix préservée : Vos images et votre style restent entièrement les vôtres.',
        poemTip: 'Conseil doux : Lisez vos vers à voix haute—vos pauses naturelles indiquent souvent les meilleurs retours à la ligne.',
        rootHeading: (w) => `Racines du mot : ${w}`,
        coirSummary: 'Origine : Du malayalam « kayar » (കയർ), corde tressée en fibres de noix de coco.',
        coirB1: '• Voyage du mot : Malayalam « kayar » -> portugais « cairo » -> anglais « coir ».',
        coirB2: '• Astuce mémo : Entendez « coir » dans le malayalam « kayar » (corde de coco).',
        saudadeSummary: 'Origine : Du latin « solitas » (solitude) vers le portugais « Saudade ».',
        saudadeB1: '• Sens : Une nostalgie douce-amère et reconnaissante envers un être ou un souvenir.',
        saudadeB2: '• Astuce mémo : Reliez « Saudade » à « solitude » — un manque tendre et lumineux.',
        rootFallbackSummary: (w, fam) => `« ${w} » vient de la famille ${fam}, façonné par l’usage quotidien au fil du temps.`,
        rootFallbackB1: '• Indice : Les sons reflètent des emprunts anciens entre langues vivantes.',
        rootFallbackB2: (w) => `• Astuce mémo : Prononcez « ${w} » à voix haute avec une image simple en tête.`
      }
    };

    const s = mockStrings[activeLang] || mockStrings.ml;

    if (appType === 'jargon') {
      const rules = [
        [/\bpursuant to\b/gi, 'following'],
        [/\bplease be advised that\b/gi, 'just so you know,'],
        [/\bwe are unable to\b/gi, 'we cannot'],
        [/\bexpedite\b/gi, 'speed up'],
        [/\breimbursement request\b/gi, 'refund request'],
        [/\bprior to\b/gi, 'before'],
        [/\bconclusion of\b/gi, 'end of'],
        [/\bquarterly fiscal audit\b/gi, 'end-of-quarter check'],
        [/\bfailure to remit\b/gi, 'if you do not send'],
        [/\brequisite documentation\b/gi, 'needed forms'],
        [/\bwithin the stipulated timeframe\b/gi, 'on time'],
        [/\bmay result in\b/gi, 'could lead to'],
        [/\btemporary suspension of portal privileges\b/gi, 'a short pause on your account access'],
        [/\butilize\b/gi, 'use'],
        [/\bfacilitate\b/gi, 'help with'],
        [/\bleverage\b/gi, 'use'],
        [/\bin order to\b/gi, 'to'],
        [/\bcommence\b/gi, 'start'],
        [/\bterminate\b/gi, 'end'],
        [/\bsubsequent to\b/gi, 'after'],
        [/\bat your earliest convenience\b/gi, 'when you have a moment']
      ];
      let rewritten = text;
      rules.forEach(([pattern, next]) => {
        rewritten = rewritten.replace(pattern, next);
      });
      rewritten = rewritten.replace(/\s+/g, ' ').trim();
      if (rewritten) {
        rewritten = rewritten.charAt(0).toUpperCase() + rewritten.slice(1);
      }

      const words = text.split(/\s+/).filter(Boolean).length;
      const simpleWords = rewritten.split(/\s+/).filter(Boolean).length;

      return [
        `${s.jargonHeading}\n${rewritten}`,
        '',
        s.jargonBulletsTitle,
        s.jargonB1(words, simpleWords),
        s.jargonB2,
        s.jargonB3
      ].join('\n');
    }

    if (appType === 'poem') {
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const wordCount = text.split(/\s+/).filter(Boolean).length;
      const notes = [];

      if (/(?:^|\s)i(?:\s|$)/m.test(text)) {
        notes.push(s.poemGrammarCap);
      }
      if (/\b(teh|recieve|seperate|untill|occured|beautifull)\b/i.test(text)) {
        notes.push(s.poemSpellingTip);
      }
      if (!notes.length) {
        notes.push(s.poemClean);
      }

      const avgWords = lines.length ? Math.round(wordCount / lines.length) : wordCount;
      notes.push(s.poemFlow(lines.length, avgWords));
      notes.push(s.poemVoice);

      return [
        s.poemHeading,
        s.poemIntro,
        '',
        ...notes,
        '',
        s.poemTip
      ].join('\n');
    }

    const cleanWord = text.split(/\s+/)[0] || text;
    const normalizedFull = text.toLowerCase().trim();
    const key = cleanWord.toLowerCase().replace(/[.,!?;:"'()]/g, '');

    if (normalizedFull.includes('കയർ') || normalizedFull.startsWith('coir')) {
      return [s.rootHeading('Coir (കയർ)'), s.coirSummary, '', s.coirB1, s.coirB2].join('\n');
    }
    if (key === 'saudade') {
      return [s.rootHeading('Saudade'), s.saudadeSummary, '', s.saudadeB1, s.saudadeB2].join('\n');
    }

    const hasMalayalam = /[\u0D00-\u0D7F]/.test(cleanWord);
    let guessedFamily = 'English / Indo-European';
    if (hasMalayalam) guessedFamily = 'Malayalam (Dravidian / Sanskrit-influenced)';
    else if (/[äöüß]/i.test(cleanWord) || /(keit|heit|ung|sch)$/i.test(cleanWord)) guessedFamily = 'German (Germanic)';
    else if (/[çàèéê]/i.test(cleanWord) || /(eau|eux|oir|ment)$/i.test(cleanWord)) guessedFamily = 'French (Romance / Latin)';
    else if (/[ñáíóú]/i.test(cleanWord) || /(ción|dad|miento|esa|ito|ita)$/i.test(cleanWord)) guessedFamily = 'Spanish (Romance / Latin)';

    return [
      s.rootHeading(text),
      s.rootFallbackSummary(text, guessedFamily),
      '',
      s.rootFallbackB1,
      s.rootFallbackB2(text)
    ].join('\n');
  }

  async function runMafolioApp({ appType, text, lang = currentLang, honeypot = '' }) {
    const activeLang = VALID_LANGS.includes(lang) ? lang : DEFAULT_LANG;
    if (String(honeypot || '').trim().length > 0) {
      return { ok: false, error: t('apps.modal.errSpam') };
    }

    if (USE_MOCK_MODE) {
      return {
        ok: true,
        source: 'mock',
        result: runLocalMafolioAppMock(appType, text, activeLang)
      };
    }

    const base = getApiBase();
    const endpoint = base ? `${base}/api/mafolio-app` : '/api/mafolio-app';
    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appType, text, lang: activeLang, honeypot })
    }, 12000);

    const json = await res.json().catch(() => null);
    if (!res.ok || !json || !json.ok) {
      return {
        ok: false,
        error: (json && json.error) || `Request failed (${res.status})`
      };
    }

    return {
      ok: true,
      source: json.source || 'worker',
      result: json.result
    };
  }

  function initMiniApps() {
    const modal = document.getElementById('mafolio-app-modal');
    if (!modal) return;

    const closeBtn = document.getElementById('mafolio-app-close');
    const tagEl = document.getElementById('mafolio-app-tag');
    const titleEl = document.getElementById('mafolio-app-title');
    const descEl = document.getElementById('mafolio-app-desc');
    const samplesEl = document.getElementById('mafolio-app-samples');
    const form = document.getElementById('mafolio-app-form');
    const inputLabelEl = document.getElementById('mafolio-app-input-label');
    const inputEl = document.getElementById('mafolio-app-input');
    const errorEl = document.getElementById('mafolio-app-error');
    const honeypotEl = document.getElementById('mafolio-app-honeypot');
    const submitBtn = document.getElementById('mafolio-app-submit');
    const outputCard = document.getElementById('mafolio-app-output');
    const outTitleEl = document.getElementById('mafolio-app-out-title');
    const modeEl = document.getElementById('mafolio-app-mode');
    const outBodyEl = document.getElementById('mafolio-app-out-body');
    const copyBtn = document.getElementById('mafolio-app-copy');
    const resetBtn = document.getElementById('mafolio-app-reset');

    let activeAppType = 'jargon';
    let activeSourceLabel = 'mock';
    let isSubmitting = false;
    let lastCopyText = '';

    function getAppMeta(appType) {
      const key = appType === 'poem' || appType === 'roots' ? appType : 'jargon';
      return {
        tag: t(`apps.${key}.badge`),
        title: t(`apps.${key}.title`),
        desc: t(`apps.${key}.modalDesc`),
        label: t(`apps.${key}.label`),
        placeholder: t(`apps.${key}.placeholder`),
        actionLabel: t(`apps.${key}.action`),
        samples: [
          { label: t(`apps.${key}.sample1Label`), value: t(`apps.${key}.sample1Value`) },
          { label: t(`apps.${key}.sample2Label`), value: t(`apps.${key}.sample2Value`) }
        ]
      };
    }

    function syncModalTranslations() {
      const cfg = getAppMeta(activeAppType);
      if (closeBtn) closeBtn.setAttribute('aria-label', t('apps.modal.closeLabel'));
      tagEl.textContent = cfg.tag;
      titleEl.textContent = cfg.title;
      descEl.textContent = cfg.desc;
      inputLabelEl.textContent = cfg.label;
      inputEl.placeholder = cfg.placeholder;
      inputEl.rows = activeAppType === 'roots' ? 2 : 4;

      if (!isSubmitting) {
        submitBtn.textContent = cfg.actionLabel;
      }

      samplesEl.innerHTML = '';
      cfg.samples.forEach((sample) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'app-sample-chip';
        chip.textContent = sample.label;
        chip.addEventListener('click', () => {
          inputEl.value = sample.value;
          errorEl.textContent = '';
          inputEl.focus();
        });
        samplesEl.appendChild(chip);
      });

      if (!outputCard.hidden) {
        outTitleEl.textContent = cfg.title;
        modeEl.textContent = activeSourceLabel === 'mock' ? t('apps.modal.mockBadge') : t('apps.modal.liveBadge');
      }
      copyBtn.textContent = t('apps.modal.copy');
      resetBtn.textContent = t('apps.modal.reset');
    }

    function resetOutputAndError() {
      errorEl.textContent = '';
      outputCard.hidden = true;
      outBodyEl.innerHTML = '';
      lastCopyText = '';
      copyBtn.textContent = t('apps.modal.copy');
    }

    function resetTool() {
      inputEl.value = '';
      if (honeypotEl) honeypotEl.value = '';
      resetOutputAndError();
      inputEl.focus();
    }

    function renderOutput(result, sourceLabel) {
      const cfg = getAppMeta(activeAppType);
      activeSourceLabel = sourceLabel || 'mock';
      outTitleEl.textContent = cfg.title;
      modeEl.textContent = activeSourceLabel === 'mock' ? t('apps.modal.mockBadge') : t('apps.modal.liveBadge');
      outBodyEl.innerHTML = '';

      const resultText = typeof result === 'string'
        ? result
        : [
            result && result.title,
            result && result.summary,
            ...(Array.isArray(result && result.bullets) ? result.bullets.map((b) => `• ${b}`) : []),
            result && result.tip
          ].filter(Boolean).join('\n');

      const pre = document.createElement('p');
      pre.className = 'app-output-summary';
      pre.textContent = resultText;
      outBodyEl.appendChild(pre);

      lastCopyText = resultText;
      copyBtn.textContent = t('apps.modal.copy');
      outputCard.hidden = false;
    }

    function openMiniApp(appType) {
      activeAppType = appType === 'poem' || appType === 'roots' ? appType : 'jargon';
      submitBtn.disabled = false;
      isSubmitting = false;
      resetTool();
      syncModalTranslations();
      openModal('mafolio-app-modal');
    }

    document.querySelectorAll('[data-open-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openMiniApp(btn.dataset.openApp);
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorEl.textContent = '';

      const honeypot = honeypotEl ? honeypotEl.value.trim() : '';
      if (honeypot) {
        errorEl.textContent = t('apps.modal.errSpam');
        return;
      }

      const text = inputEl.value.trim();
      if (!text) {
        errorEl.textContent = t('apps.modal.errEmpty');
        inputEl.focus();
        return;
      }

      const cfg = getAppMeta(activeAppType);
      isSubmitting = true;
      submitBtn.disabled = true;
      submitBtn.textContent = t('apps.modal.working');

      try {
        const response = await runMafolioApp({ appType: activeAppType, text, lang: currentLang, honeypot });
        if (!response || !response.ok) {
          errorEl.textContent = (response && response.error) || t('apps.modal.errFailed');
          return;
        }
        renderOutput(response.result, response.source);
      } catch {
        errorEl.textContent = t('apps.modal.errFailed');
      } finally {
        isSubmitting = false;
        submitBtn.disabled = false;
        submitBtn.textContent = getAppMeta(activeAppType).actionLabel;
      }
    });

    copyBtn.addEventListener('click', async () => {
      if (!lastCopyText) return;
      try {
        await navigator.clipboard.writeText(lastCopyText);
        copyBtn.textContent = t('apps.modal.copied');
      } catch {
        const ta = document.createElement('textarea');
        ta.value = lastCopyText;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        copyBtn.textContent = t('apps.modal.copied');
      }
      setTimeout(() => {
        copyBtn.textContent = t('apps.modal.copy');
      }, 2000);
    });

    resetBtn.addEventListener('click', resetTool);

    refreshMiniApps = () => {
      // Re-translate open modal text without clearing typed input or output card
      if (!modal.hidden) {
        syncModalTranslations();
      }
    };
  }

  /* --------------------------------------------------------------------------
     5-Language i18n Engine (Default: Malayalam 'ml')
     -------------------------------------------------------------------------- */
  function applyLanguage(lang) {
    if (!VALID_LANGS.includes(lang)) lang = DEFAULT_LANG;
    currentLang = lang;
    document.documentElement.lang = lang;

    try {
      localStorage.setItem(STORAGE_KEYS.lang, lang);
    } catch {
      // Ignore storage errors
    }

    const selectEl = document.getElementById('lang-select');
    if (selectEl && selectEl.value !== lang) {
      selectEl.value = lang;
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      el.textContent = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      el.setAttribute('placeholder', t(key));
    });

    syncInlineEditableState();

    refreshTimeline();
    refreshLearn();
    refreshBooks();
    refreshPoems();
    refreshThoughts();
    refreshLibrary();
    refreshGallery();
    refreshMiniApps();
  }

  function initLanguageSwitcher() {
    const selectEl = document.getElementById('lang-select');
    selectEl.value = currentLang;

    selectEl.addEventListener('change', (e) => {
      applyLanguage(e.target.value);
    });

    applyLanguage(currentLang);
  }

  /* --------------------------------------------------------------------------
     Bootstrap
     -------------------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initThemePills();
    initNavigation();
    initReveal();
    initTimeline();
    initLearningHub();
    initBooks();
    initPoems();
    initThoughts();
    initLibrary();
    initGallery();
    initMiniApps();
    initInlineEditing();
    initAdminControls();
    initLanguageSwitcher();
    fetchRemoteSiteData();
  });
})();
