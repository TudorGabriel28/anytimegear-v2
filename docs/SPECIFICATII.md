# AnytimeGear: specificațiile platformei

AnytimeGear este un magazin de închiriat echipament sportiv cu ziua. Clientul rezervă online și plătește la ridicare.

## Ce poate face clientul

- **Caută** după perioadă, cantitate și cuvinte. Căutarea merge în ambele limbi și fără diacritice.
- **Filtrează și sortează** după categorie, marcă și preț pe zi, după popularitate sau noutate.
- **Vede produsul în 3D**, cu specificații, preț, valoare de înlocuire și un calendar cu bucățile libere în fiecare zi.
- **Pune mai multe produse în coș**, toate pentru aceeași perioadă. Coșul rămâne salvat în browser.
- **Rezervă** după ce intră în cont și primește un cod de rezervare, de forma AG-7K2M9.
- **Își urmărește închirierile** și le poate anula înainte de ziua ridicării.

## Ce poate face personalul

- **Comenzi:** vede întâi ce a întârziat și ce trebuie returnat azi, caută după cod sau client, filtrează după stare și marchează returnările.
- **Produse:** adaugă, editează și șterge. Numele, descrierea și specificațiile se scriu în română și în engleză.
- **Aspect:** alege pentru fiecare produs una dintre cele 14 forme 3D și două culori.
- **Categorii și subcategorii:** adaugă, redenumește și șterge. Fiecare categorie are culoarea ei.

## Regulile de închiriere

| Subiect | Regula |
|---|---|
| Durata | Cel mult 60 de zile. Prima și ultima zi se numără: de vineri până duminică sunt trei zile |
| Cât de devreme | Perioada începe cel mai devreme azi și se termină în cel mult 365 de zile |
| Prețul | Preț pe zi × cantitate × număr de zile |
| Plata | La ridicare; pe site nu se plătește nimic |
| Bucăți libere | Bucățile deținute minus cele mai multe închiriate în aceeași zi din perioadă |
| Ultima bucată | Stocul se verifică din nou în clipa rezervării, deci nu o pot lua doi clienți |
| Anularea | Gratuită, doar înainte de ziua ridicării |
| Întârzierea | Echipamentul rămâne ocupat până când personalul îl marchează ca returnat |
| Deteriorarea sau pierderea | Clientul plătește cel mult valoarea de înlocuire |
| Coșul | Cel mult 50 de produse diferite într-o comandă |
| Ștergerea | Refuzată pentru un produs cu rezervări deschise și pentru o categorie sau subcategorie care nu e goală |

O închiriere trece prin stările: urmează, în curs, returnată. Poate deveni și întârziată sau anulată.

## Conturi și limbi

- Există două tipuri de cont: **client** și **angajat**. Paginile de administrare se deschid doar pentru angajați.
- Parola are cel puțin 8 caractere, cu literă mare, literă mică, cifră și simbol. Se păstrează doar criptată ireversibil (hash).
- Pe server, autentificarea ține 7 zile.
- Site-ul e în română și engleză. Limba se schimbă din antet, fără reîncărcare, iar alegerea se ține minte.
- Prețurile sunt în dolari americani în ambele limbi.

## Ce nu face platforma

- Nu încasează plăți online și nu calculează penalizări de întârziere.
- Nu trimite e-mailuri și nu are resetare de parolă.
- Versiunea de pe GitHub Pages este demonstrativă: fiecare vizitator are propria copie a magazinului, în browserul lui. Pentru clienți reali e nevoie de versiunea cu server.
