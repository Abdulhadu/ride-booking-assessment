# Full-Stack Assessment — Test Cases

Bhai, neeche **PDF ki requirements aur starter code** se nikle hue test cases hain. **Task 1 app aur PostgreSQL par run karo. Task 2 written design par verify karo**, kyun ke PDF mein surge pricing implement karna required nahi hai.

Har case ka result **Pass**, **Fail**, ya **Not verified** mark karo. Assessment pass karne se pehle har applicable case verify karo.

## Test data

- **User A** aur **User B**, dono ke valid auth tokens.
- **Booking A1** User A ki aur **Booking B1** User B ki.
- Ek existing ride jis mein **1 seat** available ho, ek **full ride**, aur ek **nonexistent ride ID**.
- User A ke liye **10,001 bookings**. Kuch pickup addresses mein `Marina` rakho, kuch mein doosre addresses. User B ki bhi ek `Marina` booking rakho. Driver records mein name aur phone populate karo.

## 1. Submission checks

| ID | Kya verify karna hai | Pass condition |
|---|---|---|
| SUB-01 | Submission ka time aur format check karo. | Email receive hone ke **24 hours** ke andar GitHub link ya ZIP mila. Required files ek repo ya folder mein hain. |
| SUB-02 | Task 1 ka code aur concurrency proof dekho. | Fixed code ke saath concurrent booking ka runnable test ya script included hai. |
| SUB-03 | `NOTES.md` padho. | Har reported fix ke liye **root cause, fix aur verification** likhi hai. Teen reported problems aur **kam az kam do additional serious problems** identify aur fix kiye gaye hain. |
| SUB-04 | Task 2 ki design file dekho. | Design `NOTES.md` ya `DESIGN.md` mein hai, roughly **do pages** ke andar, aur relevant assumptions documented hain. |
| SUB-05 | AI disclosure verify karo. | AI use hua hai to `PROMPTS.md` mein tools ke names aur prompts order mein hain. Agar AI use nahi hua to `NOTES.md` ke top par `No AI used` hai. |

## 2. Task 1 — Seat booking

| ID | Test steps | Expected result |
|---|---|---|
| BOOK-01 | Valid token aur pickup address ke saath available ride par `POST /rides/:rideId/book` bhejo. | `201`. Ek `confirmed` booking create ho. Booking ka user, ride, driver aur pickup address correct hon. `seats_left` ek kam ho. |
| BOOK-02 | **Fresh ride with 1 seat** par candidate ka test ya script run karo. **20 valid requests concurrently** bhejo. Responses aur PostgreSQL dono check karo. | **Exactly 1 × `201` aur 19 × `409`**. Us ride ki **exactly 1 confirmed booking** ho aur `seats_left = 0` ho. |
| BOOK-03 | Jis ride mein pehle se `seats_left = 0` hai, usay book karo. | `409`. Koi nayi booking create na ho aur seat count `0` rahe. |
| BOOK-04 | Valid format wali nonexistent ride ID par request bhejo. | `404`. Koi booking create na ho. |
| BOOK-05 | Test DB mein available ride par booking insert fail karwao. Request ke baad booking aur seat count check karo. | Koi confirmed booking persist na ho aur seat count apni original value par rahe. Seat reserve aur booking insert ek saath commit hon. |

## 3. Task 1 — Booking access aur authentication

| ID | Test steps | Expected result |
|---|---|---|
| ACCESS-01 | User A ke token se `GET /bookings/A1` kholo. | `200`. A1 ki correct details milen. |
| ACCESS-02 | Usi token se URL mein ID change karke `GET /bookings/B1` kholo. | Access deny ho aur response mein B1 ki booking details na milen. `404` ya `403` se ownership enforce ho sakti hai. |
| ACCESS-03 | User B ke token se `GET /bookings/B1` kholo. | `200`. B apni booking access kar sake. |
| ACCESS-04 | Valid token se nonexistent booking ID kholo. | `404`. Koi booking detail return na ho. |
| ACCESS-05 | User A ke token se `GET /bookings` kholo. | Returned bookings sirf A ki hon. |
| ACCESS-06 | User A ke token se `GET /bookings?search=marina&sort=created_at` kholo, jab A aur B dono ke paas matching addresses hon. | Sirf A ki matching bookings milen. Search aur sort apply hone ke baad bhi ownership filter enforce ho. |
| AUTH-01 | Booking create, detail aur list routes ko **bina token** call karo. | Har route `401` de. Koi protected data ya booking creation na ho. |
| AUTH-02 | In routes ko **malformed token** se call karo. | `401`. Request authenticated treat na ho. |
| AUTH-03 | In routes ko **expired token** se call karo. | `401`. Request authenticated treat na ho. |
| AUTH-04 | In routes ko test token se call karo jis ki signature app ke trusted signing configuration se verify na ho. | `401`. Code review mein confirm ho ke middleware token **verify** karta hai. Sirf decode karke `sub` accept karna fail hai. |

## 4. Task 1 — My Bookings search aur performance

| ID | Test steps | Expected result |
|---|---|---|
| LIST-01 | User A ke liye **10,001 bookings** ke saath My Bookings kholo. Browser Network tab mein initial load dekho. | Initial view responsive ho aur PDF mein reported **20+ second load** reproduce na ho. Candidate ki list strategy initial query, response aur rendering ko control kare. Actual load time record karo. |
| LIST-02 | DB query logs ya candidate ke query trace mein aisi list response check karo jis mein multiple bookings hon. | Har booking ke liye separate driver query na chale. Driver ka **correct name aur phone** response mein available ho. |
| LIST-03 | Bina search My Bookings kholo aur `created_at` compare karo. | Latest bookings pehle aayen. |
| LIST-04 | `marina` search karo jab kuch addresses mein `Marina` ya `MARINA` ho. | Pickup address ki case-insensitive substring search correct matches dikhaye. Unrelated addresses result mein na hon. |
| LIST-05 | Aisa address search karo jo exist nahi karta, phir search clear karo. | Pehle zero matching rows dikhen. Clear karne par user ki normal booking list wapas aaye. |
| LIST-06 | Large dataset par `m → ma → mar → marina` jaldi type karo. | Input responsive rahe, page freeze na ho, aur final list `marina` ke results dikhaye. |
| LIST-07 | Pehli search ki response delay karo. Doosri search ki response pehle aane do. | Purani response baad mein aakar latest search results replace na kare. |
| LIST-08 | `sort=created_at` aur phir ek unsupported `sort` value bhejo. Query construction bhi review karo. | Supported sort ka result sahi ho. Unsupported value reject ho ya safe documented default use ho. Raw request value SQL `ORDER BY` mein interpolate na ho. |

## 5. Task 2 — Surge pricing design verification

In cases ko candidate ki written design aur example requests/responses ke against check karo.

| ID | Scenario ya review check | Pass condition |
|---|---|---|
| SURGE-01 | **Quote API** ka example request aur response padho. | Rider ko booking se pehle exact quoted amount, currency aur quote validity samajh aaye. Response mein quote ko booking se link karne ka mechanism ho. |
| SURGE-02 | **Booking API** ka example request aur response padho. | Design show kare ke booking kis quote ke against confirm hoti hai aur final charge usi quote se kaise derive hota hai. |
| SURGE-03 | PostgreSQL schema aur indexes review karo. | Required records aur relationships defined hon. Indexes candidate ke described lookup aur booking flows ko support karte hon. |
| SURGE-04 | Ek zone mein demand barhao ya available drivers kam karo. Design mein next refresh trace karo. | Candidate explain kare ke recent ride requests aur available drivers se multiplier kaise calculate hota hai, **har 10 seconds** kaise refresh hota hai, aur kahan store hota hai. |
| SURGE-05 | **3 cities × about 400 zones** aur **5,000 price requests/sec** wala peak scenario walk through karo. | Read path, cache strategy aur PostgreSQL/Redis ki responsibilities clear hon. Candidate explain kare ke pickup pin move hone par aane wali request volume kaise handle hogi. |
| SURGE-06 | Rider ko **1,200 PKR** quote mila. Surge upar gaya. Rider **90 seconds** mein book karta hai. | Final charge exactly **1,200 PKR** ho. |
| SURGE-07 | Rider ko **1,200 PKR** quote mila. Surge neeche gaya. Rider **90 seconds** mein isi quote se book karta hai. | Final charge exactly **1,200 PKR** ho. |
| SURGE-08 | Rider **2 minutes ke baad** expired quote se confirm karta hai. | Expired quote se booking confirm na ho. Agar system fresh price deta hai to woh rider ko dikhai jaye aur charge se pehle confirm ho. |
| SURGE-09 | Rider booking request mein quoted amount ya multiplier ko edit karta hai. | Edited client value charge decide na kare. Server trusted quote se exact amount enforce kare ya request reject kare. |
| SURGE-10 | User B, User A ka quote use karke book karne ki koshish karta hai. | B us quote se booking confirm na kar sake. |
| SURGE-11 | Rider ek pickup par quote leta hai aur usi quote se different pickup par book karne ki koshish karta hai. | Purana quote changed trip inputs par apply na ho. Updated price ho to rider ko booking se pehle dikhai jaye. |
| SURGE-12 | Ek booking confirmation request repeat hoti hai. | Design explain kare ke retry ya replay se quote lock ka misuse, duplicate booking, ya duplicate charge kaise prevent hoga. |
| SURGE-13 | **Redis peak traffic par 5 minutes down** hai. Rider naya quote mangta hai. | Candidate exact rider-facing behavior bataye. Agar quote milta hai to woh price booking ke waqt honor ho sake. Agar quote temporarily unavailable hai to rider ko clear response mile. |
| SURGE-14 | Redis outage se pehle rider ko quote mil chuka hai. Woh **2-minute window ke andar** book karta hai. | Design explain kare ke outage ke dauran valid quote ka trusted amount kaise recover ya verify hoga aur rider ko **exactly wahi price** kaise charge hogi. |
| SURGE-15 | Redis outage ke dauran rider expired quote se book karta hai. | Expired price honor na ho aur koi naya amount rider ko dikhaye aur confirm karwaye baghair charge na ho. Candidate bataye rider ko kya response milega. |
| SURGE-16 | V1 scope aur assumptions padho. | Candidate clearly likhe ke first version se kya leave out karega, kyun, aur design kin assumptions par depend karti hai. |

## 6. Follow-up call

| ID | Kya karwana hai | Pass condition |
|---|---|---|
| LIVE-01 | Candidate se **15-minute follow-up** mein apna solution walk through karwao. | Candidate explain kar sake ke bugs kahan the, fixes kaise kaam karti hain, aur unhein kaise verify kiya. |
| LIVE-02 | Existing code mein ek chhoti change live karwao. Misal ke taur par, candidate ke concurrency script ko **2 seats** ke saath run karwao aur expected counts adjust karwao. | Candidate relevant code samjhe, change khud kare, aur test mein **2 successes, 18 conflicts, 2 confirmed bookings aur 0 seats left** verify kar sake. |

**Final pass rule:** Submission checks, Task 1 ke runnable cases, Task 2 ke design cases aur live walkthrough sab verify ho jayen to **Pass** mark karo. Har failure ke liye **case ID, expected result, actual result aur evidence** likho. Example: `BOOK-02 | Expected 1 confirmed booking | Actual 2 confirmed bookings | PostgreSQL count = 2`.
