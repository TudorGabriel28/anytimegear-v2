# Languages

English (`en`) and Romanian (`ro`). One switch in the header changes everything at once, with no reload; the choice is saved in the browser. A first visit follows the browser's language.

Three kinds of text, each with one home:

| Text | Where | Read it with |
|---|---|---|
| Interface | `apps/web/src/i18n/{en,ro}/{common,shop,account,staff}.ts` | `const { t } = useI18n()` |
| Shop content (names, descriptions, specs) | `Localized` fields `{ en, ro }`, edited by staff | `l(product.name)` |
| Errors and validation | `packages/core/src/messages.ts`; sent as `{ key, params }` | `m(error.ref)` |

Dates, money and counts come from `f` (`f.money`, `f.period`, `f.days`). Counts need `plural()`: Romanian has three forms (1 produs, 2 produse, 20 de produse).

Rules
- Never build a sentence by joining translated pieces; use a function with parameters.
- Use ă â î ș ț with comma below (U+0219, U+021B), never the cedilla forms.
- Romanian copy is informal singular ("Alege datele", "coșul tău"), short, and natural rather than word for word. Buttons use the imperative: "Adaugă în coș", "Rezervă".
- Slugs, brands and references are not translated. Prices stay in US dollars.
- Search ignores language and diacritics.

Vocabulary: bag = coș; reserve = rezervă; rental = închiriere; gear = echipament; pickup = ridicare; return = returnare; overdue = întârziat; staff desk = administrare; units = bucăți; replacement value = valoare de înlocuire; Court = Teren; Snow = Zăpadă; Water = Apă; Trail = Drumeție; Wheels = Pe roți.
