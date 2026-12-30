# KIEF Full-Stack Assessment — Candidate Review Checklist

Bhai, is assessment mein sab se pehle **teen cheezen khud verify karo**. Last seat par race condition fix hai, ek user doosre user ki booking access nahi kar sakta, aur 10,000+ bookings par search responsive hai. Phir hidden bugs, surge pricing design aur live walkthrough assess karo.

Neeche checks aur expected results hain. Har candidate ke liye same seed data aur test cases use karo.

## 1. Submission aur setup

- **App run karo.** Fresh clone ya ZIP se candidate ki instructions follow karo. PostgreSQL schema aur migrations apply karo. Backend aur frontend start karke My Bookings kholo.
- **`NOTES.md` padho.** Har fix ke liye **root cause, change, aur verification** honi chahiye. “Used a transaction” se zyada useful explanation yeh hai ke purane flow mein race kahan thi aur test ne final database state kya verify ki.
- **AI disclosure check karo.** AI use hua hai to `PROMPTS.md` mein tool names aur prompts order mein hon. Agar AI use nahi hua to PDF ke mutabiq `NOTES.md` ke top par `No AI used` ho. Candidate ki understanding live call mein verify karo.

## 2. Task 1 — Ride-booking app

### A. Concurrent booking

Candidate ka required test ya script **real PostgreSQL** ke against run karo. Requests ko parallel start karo aur har run ke liye fresh ride use karo. Test ka result API aur database dono mein verify karo.

| Test | Pass result |
|---|---|
| Fresh ride, **1 seat**, 20 concurrent valid requests | Exactly **1 × `201`**, baqi **19 × `409`**. DB mein **1 confirmed booking**, `seats_left = 0`. |
| Fresh ride, **3 seats**, 20 concurrent valid requests | Exactly **3 successes**, **17 conflicts**, DB mein **3 confirmed bookings**, `seats_left = 0`. |
| Ride pehle se full hai | `409`, zero new bookings, seat count unchanged. |
| Valid ID hai magar ride exist nahi karti | `404`, zero new bookings. |
| Test DB mein booking insert intentionally fail karwao | Request controlled error de. Seat count original value par ho aur koi booking persist na ho. |

**Code mein dekho**

- Seat reserve karna aur booking insert **ek atomic DB operation** ke taur par commit hon. Same transaction mein conditional `UPDATE … WHERE seats_left > 0 RETURNING …` ya `SELECT … FOR UPDATE` dono valid approaches hain.
- `pg` transaction mein `BEGIN`, queries, `COMMIT` aur `ROLLBACK` **same checked-out client** par hon. Error path par client release bhi verify karo.
- Script actual concurrency create kare, exact counts assert kare aur failure par fail ho. Pehla test fresh data par **3 baar** run karo.

### B. Booking ownership

Do users seed karo. **User A** ki booking `A1` aur **User B** ki booking `B1` rakho. Dono ke valid tokens use karo aur browser ke saath direct API responses bhi inspect karo.

| Test | Pass result |
|---|---|
| A requests `GET /bookings/A1` | `200`, A ki correct booking. |
| A requests `GET /bookings/B1` | Access deny ho. `404` se existence bhi disclose nahi hoti. Agar `403` use kiya hai to candidate se API behavior explain karwao. |
| A requests `GET /bookings` | Sirf A ki bookings. Search, sort aur pagination par bhi ownership filter apply ho. |
| B apni booking kholta hai | `200`, B ki correct booking. |
| Request mein auth token missing hai | `401`, booking data return na ho. |

**Code mein dekho:** Ownership backend par authenticated user ID se enforce ho. Booking lookup mein `id` ke saath `user_id` scope karna ek seedha solution hai. Client-side hiding ko access control mat samjho.

### C. My Bookings performance aur React behavior

Target user ke liye **10,001+ bookings** seed karo. Kuch records mein `Marina` rakho, kuch mein same `created_at`, aur doosre user ke liye bhi matching addresses rakho. Browser Network tab aur backend query logs ke saath test karo.

| Test | Pass result |
|---|---|
| My Bookings open karo | Response aur rendered rows bounded hon. Pehli screen ke liye saari 10,001 bookings fetch ya render na hon. Driver details sahi aayen. |
| 10 aur 50 bookings wali pages compare karo | Driver lookup queries row count ke saath linearly na barhein. `JOIN` ya batched lookup dono acceptable hain. |
| `marina` aur `MARINA` search karo | Case-insensitive address matches milen. Doosre user ki bookings result mein na hon. |
| `marina & co` search karo | Search poori string ke saath server tak jaye. `&` query parameter ko accidentally split na kare. |
| `m → ma → marina` jaldi type karo | Input responsive rahe. Network requests typing ke saath unnecessarily multiply na hon. |
| Purani search response deliberately late aaye | Purani response latest search results ko overwrite na kare. |
| Agli page kholo, phir search badlo | Stable ordering mile. Same timestamps par duplicate ya skipped rows na hon. Nayi search correct starting page se aaye. |
| Zero matches aur API failure alag check karo | Empty result aur error ka UI clear ho. Page crash na kare. |

**Code mein dekho**

- PDF ke schema mein primary keys ke ilawa indexes nahi hain. Candidate ki migration ko actual filter aur ordering ke against dekho. Default list ke liye `(user_id, created_at DESC, id DESC)` ek reasonable example hai. `%term%` substring search ka access pattern alag hai. Candidate se us query ka `EXPLAIN ANALYZE` ya measured behavior dikhao.
- React mein state array par in-place `.sort()` remove ya fix ho. Rows ke liye stable `booking.id` key ho. Debounce ke saath `AbortController` ya request identity se stale responses handle ho sakti hain.
- Same machine aur dataset par initial load time, response size aur DB query count record karo. PDF ne fixed latency target specify nahi kiya, is liye measured improvement aur bounded work dekho.

### D. Do serious hidden bugs

PDF ke starter code mein yeh dono issues specifically check karo.

| Bug | Pass result |
|---|---|
| **JWT sirf decode ho raha tha.** `jwt.decode()` identity verify nahi karta. | Candidate actual signature verification use kare. Valid token accepted ho. Expired, malformed aur untrusted signature wale test tokens `401` dein. Verified payload mein invalid user ID bhi reject ho. |
| **`sort` directly SQL mein interpolate ho raha tha.** | Sirf supported sort options fixed SQL expressions se map hon. Unknown sort value controlled `400` de ya documented safe default use kare. Query mein raw user-controlled `sort` na jaye. |

**Additional signals:** malformed `rideId` aur booking IDs par controlled validation, missing ya blank `pickupAddress` par `400`, bounded page size, aur unexpected DB errors par consistent handling. In findings ko `NOTES.md` mein dekho. Extra scope ko mandatory tabhi banao agar sab candidates ko pehle se bataya ho.

## 3. Task 2 — Surge pricing design

Yeh **design task** hai. `NOTES.md` ya `DESIGN.md` mein roughly do pages ke andar decisions assess karo. Endpoint names flexible hain.

| Kya check karna hai | Strong answer mein kya hoga |
|---|---|
| **API contract** | Quote aur booking flows ke example requests/responses. Rider ko quoted amount, currency, quote ID aur expiry milti hai. Expired quote ka clear response hai. |
| **Database schema aur indexes** | Zones aur pricing records ka data model. Confirmed booking se charged amount aur associated quote trace kiya ja sake. Indexes actual lookups aur uniqueness requirements ke mutabiq hon. |
| **10-second refresh** | Demand aur available drivers ki counting explain ho. Zero drivers, bounds, stale data aur overlapping worker runs ka behavior clear ho. ~1,200 zones ka update flow samajh aaye. |
| **5,000 requests/sec** | Candidate explain kare ke hot path mein kya cached hai, cache keys kis scope par hain, aur PostgreSQL par kitni read/write load jayegi. Agar har quote DB mein persist hota hai, peak write volume ka estimate aur trade-off de. |
| **Redis 5 minutes down** | Candidate separately bataye ke **valid existing quote**, **new quote** aur **expired quote** par rider kya dekhega. Bounded fallback ya explicit temporary unavailability coherent choices hain. Agreed amount silently change na ho. |
| **2-minute price lock aur abuse prevention** | Booking server authoritative quote use kare. Quote rider aur relevant trip inputs se bound ho. Price, currency, expiry aur repeated confirmation handle hon. Retry se duplicate booking ya charge na bane. |
| **V1 scope aur trade-offs** | Candidate bataye kya defer kiya, kyun, aur kaun si assumptions scale ya reliability ko affect karti hain. |

### Surge design verify karne ke liye scenarios

1. **Rider ko 1,200 PKR quote mila. 30 seconds baad surge barh gaya. Rider 90 seconds par book karta hai.** Expected charge **1,200 PKR**.
2. **Rider 2-minute expiry ke baad confirm karta hai.** Expected outcome fresh quote dikhana aur us price ki confirmation lena. Automatic repricing par booking na ho.
3. **Rider quote lene ke baad pickup ya trip inputs change karta hai.** Changed trip ke liye fresh quote ya clear mismatch response mile.
4. **Doosra rider wohi quote ID use karta hai.** Booking reject ho.
5. **Confirmation request network timeout ke baad dobara aati hai.** Same booking outcome safely return ho ya duplicate prevent ho. Do charges na lagen.
6. **Redis crash hota hai jab issued quote abhi valid hai.** Candidate exact response explain kare. Agar valid quote honor karne ka claim hai, to design mein trusted quote data verify ya recover karne ka credible path ho. Agar recovery possible nahi, rider ko clear temporary error mile aur koi surprise charge na ho. Is limitation ko price-lock requirement ke against dekho.
