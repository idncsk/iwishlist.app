import type { Locale, Site } from "@/lib/sites";

/*
 * DRAFT legal texts. They describe what the app actually does, but they are
 * not legal advice: have them reviewed before launch, and set `operator` and
 * `contactEmail` for each site in SITES.
 */

export const LEGAL_UPDATED = "2026-11-30";

type Ctx = { site: Site; locale: Locale };

function who(site: Site) {
  return site.operator ?? site.name;
}

function Contact({ site, locale }: Ctx) {
  if (!site.contactEmail) return <>{locale === "sk" ? "cez kontakt uvedený na tejto stránke" : "via the contact on this site"}</>;
  return <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>;
}

export function PrivacyContent(ctx: Ctx) {
  const { site, locale } = ctx;
  if (locale === "sk") {
    return (
      <>
        <p>
          Prevádzkovateľom služby {site.name} je {who(site)}. Údaje spracúvame len v rozsahu potrebnom na fungovanie
          zoznamov želaní. Kontakt pre otázky o súkromí: <Contact {...ctx} />.
        </p>
        <h2>Aké údaje spracúvame</h2>
        <ul>
          <li>Účet: meno, e-mail, profilová fotka (ak ju poskytne Google alebo Facebook), zvolený jazyk.</li>
          <li>Pri prihlásení e-mailom: heslo uložené len ako bezpečný hash.</li>
          <li>Pri prihlásení cez Google/Facebook: identifikátor účtu u poskytovateľa. Žiadame len meno, e-mail a profilovú fotku.</li>
          <li>Tvoje zoznamy želaní a položky, ktoré do nich zadáš.</li>
          <li>Rezervácie darčekov: ktorý používateľ zarezervoval ktorú položku. Autor zoznamu túto informáciu nikdy nevidí.</li>
          <li>Technické údaje relácie: IP adresa a prehliadač (ochrana pred zneužitím, obmedzenie počtu pokusov).</li>
        </ul>
        <h2>Na čo ich používame a právny základ</h2>
        <p>
          Na poskytovanie služby, o ktorú žiadaš (plnenie zmluvy, čl. 6 ods. 1 písm. b GDPR), a na zabezpečenie služby
          proti zneužitiu (oprávnený záujem, čl. 6 ods. 1 písm. f GDPR). Neposielame marketing, nepredávame údaje a
          nepoužívame reklamné ani analytické nástroje tretích strán.
        </p>
        <h2>Kde sú údaje uložené a kto k nim má prístup</h2>
        <p>
          Údaje sú uložené v databáze na našom vlastnom serveri. Tretie strany dostávajú údaje len v nevyhnutnom
          rozsahu: Google a Facebook pri prihlásení (podľa ich vlastných zásad) a poskytovateľ e-mailovej služby pri
          odoslaní potvrdzovacích e-mailov.
        </p>
        <h2>Cookies</h2>
        <p>
          Používame len nevyhnutné cookies: prihlásenie (relácia), zvolený jazyk a odomknutie zoznamu chráneného heslom.
          Vzhľad (svetlý/tmavý) sa ukladá len v tvojom prehliadači.
        </p>
        <h2>Ako dlho</h2>
        <p>
          Kým máš účet. Zoznamy môžeš kedykoľvek vymazať; zmazaním účtu sa natrvalo vymažú všetky tvoje údaje vrátane
          zoznamov a rezervácií.
        </p>
        <h2>Tvoje práva</h2>
        <p>
          Máš právo na prístup k údajom, ich opravu, vymazanie, prenosnosť a námietku. Údaje si môžeš stiahnuť aj
          vymazať sám(a) v sekcii Účet. Máš tiež právo podať sťažnosť na dozorný orgán (na Slovensku Úrad na ochranu
          osobných údajov SR).
        </p>
      </>
    );
  }
  return (
    <>
      <p>
        {site.name} is operated by {who(site)}. We only process the data needed to run wish lists. Privacy contact:{" "}
        <Contact {...ctx} />.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>Account: name, email, profile picture (if Google or Facebook provides one), preferred language.</li>
        <li>Email sign-in: your password, stored only as a secure hash.</li>
        <li>Google/Facebook sign-in: your account identifier with that provider. We only ask for name, email and profile picture.</li>
        <li>Your wish lists and the items you add.</li>
        <li>Gift reservations: which user reserved which item. The list owner never sees this.</li>
        <li>Session data: IP address and browser (abuse protection and rate limiting).</li>
      </ul>
      <h2>Why, and on what legal basis</h2>
      <p>
        To provide the service you ask for (contract, Art. 6(1)(b) GDPR) and to protect it from abuse (legitimate
        interest, Art. 6(1)(f) GDPR). We don&apos;t send marketing, don&apos;t sell data, and don&apos;t use third-party
        advertising or analytics tools.
      </p>
      <h2>Where data is stored and who can access it</h2>
      <p>
        Data is stored in a database on our own server. Third parties receive data only where strictly necessary: Google
        and Facebook when you sign in with them (under their own policies), and our email provider when we send
        confirmation emails.
      </p>
      <h2>Cookies</h2>
      <p>
        Strictly necessary cookies only: your sign-in session, your language, and unlocking password-protected lists.
        The light/dark theme is stored only in your browser.
      </p>
      <h2>How long</h2>
      <p>
        As long as you have an account. You can delete lists at any time; deleting your account permanently deletes all
        your data, including lists and reservations.
      </p>
      <h2>Your rights</h2>
      <p>
        You have the right to access, correct, delete and port your data, and to object. You can download or delete your
        data yourself on the Account page. You can also complain to a data protection authority.
      </p>
    </>
  );
}

export function TermsContent(ctx: Ctx) {
  const { site, locale } = ctx;
  if (locale === "sk") {
    return (
      <>
        <p>
          {site.name} je bezplatná služba na tvorbu a zdieľanie zoznamov želaní, ktorú prevádzkuje {who(site)}.
          Používaním služby súhlasíš s týmito podmienkami.
        </p>
        <h2>Používanie</h2>
        <ul>
          <li>Za obsah svojich zoznamov zodpovedáš ty. Nezverejňuj nezákonný ani urážlivý obsah.</li>
          <li>Odkaz na zoznam pošli len ľuďom, ktorým ho chceš ukázať. Kto má odkaz, môže zoznam vidieť (pri súkromných zoznamoch aj s heslom).</li>
          <li>Rezervácia je len dohoda medzi priateľmi. Nezaručujeme, že darček naozaj dostaneš.</li>
          <li>Odkazy na obchody v položkách pridávajú používatelia; za obsah cudzích stránok nezodpovedáme.</li>
        </ul>
        <h2>Dostupnosť</h2>
        <p>Službu poskytujeme „tak, ako je“, bez záruky nepretržitej dostupnosti. Službu môžeme zmeniť alebo ukončiť.</p>
        <h2>Zrušenie</h2>
        <p>Účet môžeš kedykoľvek zmazať v sekcii Účet. Účty, ktoré porušujú tieto podmienky, môžeme zrušiť.</p>
        <h2>Kontakt</h2>
        <p>
          <Contact {...ctx} />
        </p>
      </>
    );
  }
  return (
    <>
      <p>
        {site.name} is a free service for creating and sharing wish lists, operated by {who(site)}. By using it you agree
        to these terms.
      </p>
      <h2>Using the service</h2>
      <ul>
        <li>You are responsible for the content of your lists. Don&apos;t post unlawful or offensive content.</li>
        <li>Only share your list link with people you want to see it. Anyone with the link can view the list (with the password, for private lists).</li>
        <li>A reservation is an agreement between friends. We don&apos;t guarantee that you will receive a gift.</li>
        <li>Shop links in items are added by users; we aren&apos;t responsible for other websites.</li>
      </ul>
      <h2>Availability</h2>
      <p>The service is provided &quot;as is&quot;, without a guarantee of uninterrupted availability. We may change or discontinue it.</p>
      <h2>Ending</h2>
      <p>You can delete your account at any time on the Account page. We may close accounts that break these terms.</p>
      <h2>Contact</h2>
      <p>
        <Contact {...ctx} />
      </p>
    </>
  );
}

export function DataDeletionContent(ctx: Ctx) {
  const { site, locale } = ctx;
  if (locale === "sk") {
    return (
      <>
        <p>Všetky svoje údaje v {site.name} môžeš vymazať jedným z týchto spôsobov:</p>
        <ol>
          <li>Prihlás sa, otvor <a href="/account">Účet</a> a klikni na „Zmazať môj účet“. Okamžite sa vymaže účet, všetky zoznamy aj rezervácie.</li>
          <li>
            Ak si sa prihlasoval(a) cez Facebook: vo Facebooku otvor Nastavenia → Aplikácie a webové stránky, odstráň{" "}
            {site.name} a zvoľ odoslanie žiadosti o vymazanie. Tvoje údaje automaticky vymažeme.
          </li>
          <li>
            Napíš nám: <Contact {...ctx} />.
          </li>
        </ol>
      </>
    );
  }
  return (
    <>
      <p>You can delete all your data from {site.name} in any of these ways:</p>
      <ol>
        <li>Sign in, open <a href="/account">Account</a> and choose &quot;Delete my account&quot;. Your account, lists and reservations are deleted immediately.</li>
        <li>
          If you signed in with Facebook: in Facebook go to Settings → Apps and Websites, remove {site.name} and send a
          deletion request. We delete your data automatically.
        </li>
        <li>
          Contact us: <Contact {...ctx} />.
        </li>
      </ol>
    </>
  );
}
