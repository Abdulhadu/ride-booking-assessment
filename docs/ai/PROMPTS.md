# Prompts

## Tools

| Tool | Used for |
|---|---|
| **Claude** (model: Claude Opus 5.6) in the Claude desktop app, with the "superpowers" skills for planning and testing | Wrote the code, tests and documents in this project from the prompts below |


The prompts are in order and copied as they were sent, so parts are in Roman Urdu and Hindi. Only the attachment file names and long pasted terminal output are replaced with labels. The attached files are in the [attachments](attachments) folder. Scores were removed from the attached checklist and reviews.

## Contents

| Prompt | Topic |
|---|---|
| [ChatGPT](#chatgpt-prompt) | Review the project |
| [Prompt 1](#prompt-1) | Plan the project and define build rules |
| [Prompt 2](#prompt-2) | Approve the plan and start Milestone 1 |
| [Prompt 3](#prompt-3) | Verify Milestone 1 and start Milestone 2 |
| [Prompt 4](#prompt-4) | Complete Milestone 2 testing and start Milestone 3 |
| [Prompt 5](#prompt-5) | Continue after milestone testing |
| [Prompt 6](#prompt-6) | Complete Milestone 5 |
| [Prompt 7](#prompt-7) | Run the app and prepare regression testing |
| [Prompt 8](#prompt-8) | Run the full app with Docker Compose |
| [Prompt 9](#prompt-9) | Address the first review |
| [Prompt 10](#prompt-10) | Address the second review |
| [Prompt 11](#prompt-11) | Clarify payment recovery |
| [Prompt 12](#prompt-12) | Explain test output and add Swagger |


What was built in each milestone is in [MILESTONES.md](MILESTONES.md).

---

## ChatGPT prompt

> Analyze the whole project review it deeply and score each prespective like main features , code quality , project stucture, Optimizaed code practices and opmization prespective analyze the flaws, vulnerabilities and securities issues in the code base analyze the code dublications and loopwhole properly and based on all these thing review the assesment and give the original issues or the reason behind each score that is deducted by you so i can improve it as much as posible 


### Result

The review checklists and feedback were used as inputs for planning and later revisions.

---

## Prompt 1

```text
plan the project
```


### Detailed planning request and build rules

**Topic:** Plan the project, then build it

**Summary in English:** Study the whole assessment and the attached checklists. Do not add features that were not asked for. Make a plan with milestones, tests and manual test steps, and a rules file. Then build it with clean, secure, well-tested Node.js and React code that meets the attached review checks. Write the notes in simple English. Do not push the private plan files to GitHub.

**Attachments:**

- Attached file 1: [Review checklist](attachments/1-review-checklist.md)
- Attached file 2: [Test cases](attachments/2-test-cases.md)
- Attached file 3: [Coding rules from another project](attachments/3-coding-rules.md)
- The assessment PDF

The detailed request below keeps the original wording. Planning came first. Build authorization followed in Prompt 2.

### Part 1: Plan the project

> @"Attached file 1" @"Attached file 2" @"Attached file 3" @"Full-Stack-Assessment_1.pdf" Kindly first do a deep analysis of a whole assessment and then analyze what is the actual work or feature that need to develop. Don't need to add any extra feature that are not mentioned in the assessment, and you can add it without any my permission. Properly analyze all the features and test cases and all the possible test cases that happen regarding the feature that need in the assessment. After analyzing, you have to create a plan file in which is updated continuously and consider a source of truth when you are coding, and on that plan you have to provide me a complete detail of what need in simple message language, and also a deep analysis and a complete image of what you are understanding and let me know the decicion requireed from my end and ensure to rpovide the pros and cocs of each so ican be able to decide on the realitic results instead of vherring me and then once I approved the plan then you have to code it before approval nothing need to devlop, and then you have to divide all the tasks or all the features into the milestone, and each milestone contain exactly the maximum number of work that you can easily complete, and each milestone includes the test cases and unit test cases that need to be accomplished 100% before going to the next milestone. And in this milestone you also have a proper manual testing guide for me in message Urdu language, so that I can understand how a layman can easily manual test that milestone after completion. All the milestone and the code must pass through the code quality checks that are provided below, and ensure to pass all that test cases that also provided below, and ensure that the result or the assessment should be passed all the test cases testing andverifications and complete milestone one by one dont do all the milestone together Once i give persmission then complete the mileston with all the overaages if what mentioned on that milestone 

### Part 2: Build rules for the approved milestones

> In the last milestone, you also have to mention a complete node.md file in which you have to mention only the prompts of the milestone that you have used to complete that milestone. That's it. No extra prompts are needed to edit there.
>
> And node.md file should be in proper English that is simple and easy to understand for a woman that is layman or a normal person.
>
> Before pushing the code, all the milestone files that you have created are not actually pushed to the GitHub. Only the node.md file and requirement.md or the file that helps user to set up it on their laptop should be pushed. The milestone file is only for me and for you, so we can build it a very optimized and production grade feature that need in the sysrtem
>
>
> For the code quality checks, you must ensure that the Node.js Best code practices are used and ensure the code must be written properly, scalable, optimized, production grade optimized. And no duplication in code occurs. Mean if a same code is used in different file, you have to make it centralized. Use a proper design patterns and security also consider while writing the code.
> Use the /superpowers:using-superpowers  for writhing the effiecnt and optimized code 
>
> The quality check also ensured the assessment rules that I provide below make sure that you have to perform the best of the best so that these rules can produced %100 result.
>
> Haan. Is assessment mein **backend aur frontend dono TypeScript** mein hain. Backend mein **Node.js + Express** ka code review karo aur frontend mein **React `.tsx`** ka. Python code quality check is assessment ka part nahi hai.
>
> ## 1. Backend — Node.js + TypeScript
>
> | Kya check karo | Pass kab hai |
> |---|---|
> | **Booking transaction** | Seat decrement aur booking insert ek saath commit hon. Agar transaction use ki hai to `BEGIN` se `COMMIT` ya `ROLLBACK` tak same `pg` client use ho aur client release ho. Insert fail ho to seat zaya na ho. |
> | **Correct TypeScript types** | `req.user`, request inputs aur DB se aane wale important fields ke types clear hon. `as string` ko runtime validation samajh kar use na kiya ho, kyun ke type assertion incoming value check nahi karti. |
> | **Authentication aur ownership** | JWT signature verify ho. Booking detail aur list dono mein authenticated user ki ID se ownership enforce ho. User identity request body se accept na ho. |
> | **SQL aur sorting** | User ID, booking ID aur search values parameterized hon. `sort` supported options ki allowlist se aaye. Driver details ke liye har booking par separate query na chale. |
> | **Error paths** | Missing ride, full ride aur unauthorized request ka behavior clear ho. DB operation fail ho to incomplete booking ya incorrect seat count persist na ho. |
> | **Concurrency test** | Script actual parallel requests bheje aur **exactly 1 success, 19 conflicts, 1 confirmed DB booking aur 0 seats remaining** assert kare. Sirf responses print karne se verification complete nahi hoti. |
>
> ## 2. Frontend — React + TypeScript
>
> | Kya check karo | Pass kab hai |
> |---|---|
> | **Booking data types** | API response aur `BookingRow` ko diya gaya data consistent ho. Driver details ka shape backend response se match kare. |
> | **React state handling** | Candidate `bookings.sort()` se state array directly mutate na kare. Agar backend already correct order de raha hai to frontend us order ko use kar sakta hai. |
> | **Search request handling** | Search value URL mein correctly encode ho. Rapid typing par UI responsive rahe aur late response latest results ko overwrite na kare. |
> | **List rendering** | 10,001 bookings par initial fetch aur rendering ka kaam bounded ho. Rows ki key `booking.id` jaisi stable identity ho. |
> | **Response handling** | Failed API response ko bookings array ki tarah render karne se page crash na ho. Zero matches par list correctly empty ho. |
>
> ## 3. Final pass kaise decide karo
>
> - **Critical fail:** Overbooking reproduce ho, user doosre user ki booking dekh sake, JWT signature verify na ho, raw `sort` SQL mein chala jaye, ya large-account search ab bhi freeze kare.
> - **Code quality pass:** Candidate ka code readable ho, fixes normal app flow mein kaam karein, aur candidate live call mein **transaction boundary, user ownership check aur React search flow** dikha aur explain kar sake.
> - **Assessment pass:** Upar ke checks ke saath **Task 2 ka surge-pricing design** bhi verify karo. Us task mein code required nahi hai. Design mein do-minute price lock, 5,000 requests/sec ka plan aur Redis outage mein rider ko kya dikhai dega, clear hona chahiye.
>
>
> Code quality check mendatory ha before completing any milestone

**Milestones built from this prompt:**

1. [Run the original app and reproduce the bugs](MILESTONES.md#milestone-1-run-the-original-app-and-reproduce-the-bugs)
2. [Stop overbooking](MILESTONES.md#milestone-2-stop-overbooking)
3. [Secure sign-in, bookings and sorting](MILESTONES.md#milestone-3-secure-sign-in-bookings-and-sorting)
4. [Make My Bookings fast](MILESTONES.md#milestone-4-make-my-bookings-fast)
5. [Design surge pricing](MILESTONES.md#milestone-5-design-surge-pricing)
6. [Documents and final check](MILESTONES.md#milestone-6-documents-and-final-check)

### Result

The assessment scope, milestone plan, manual test steps, and code quality checks were laid out for approval. The build instructions applied after approval.

---

## Prompt 2

```text
now planing completing and milestone apporved by me so  your task is to start with milestone 1 andensure to pass the code quality check that is assigned on each milestone
```

### Result

The approved plan moved into implementation with Milestone 1. Its manual verification was confirmed in the next prompt.

---

## Prompt 3

```text
Now i have manual tested and verified th emilestone 1 go with the mielston 2 ensure the code quality checks  passed each mileston and rulles are followed properly
```

### Result

Milestone 2 followed the manual verification of Milestone 1. The next prompt confirmed Milestone 2 testing was complete.

---

## Prompt 4

```text
Now i have completed the testing of  mileston 2 go ahead with the milestone 3 ensure the code quality checks  passed each mileston and rulles are followed properly
```

### Result

Milestone 3 followed the completion of Milestone 2 testing, with the same milestone rules and quality checks.

---

## Prompt 5

```text
Now I have completed the milestone testing go with the final molestone  ensure the code quality checks  passed each mileston and rulles are followed properly
```

### Result

The work moved to the next agreed milestone after the preceding milestone testing. The following prompt explicitly requested Milestone 5.

---

## Prompt 6

```text
Now complete the milestone 5 ensure the code quality checks  passed each mileston and rulles are followed properly
```

### Result

Milestone 5 was requested under the same quality checks. The later regression-testing prompt records that the initial milestones were complete by then.

---

## Prompt 7

**Topic:** Run it and explain manual testing

**Summary in English:** Set the project up and run it on my PC yourself, and tell me here how to test each milestone one by one.

**Prompt:**

> Run the proect yoursels and since all mielstone completed by you I properly want to do a regression testing so give the way or script to test all

### Result

Local setup and regression-testing instructions were requested so the completed work could be tested together.

---

## Prompt 8

**Topic:** Run everything with Docker Compose

**Prompt:**

> In the README file, you only give the way to manually run all the things separately on a separate terminal, but you can't give any way to run all the things through Docker Compose. So also provide the command to run it through a Docker Compose as well.

### Result

Docker Compose setup was added for the full app, with startup instructions in the README.

---

## Prompt 9

**Topic:** Fix the first review

**Attachments:**

- Attached file 4: [Review of the first version](attachments/4-first-review.md)

**Prompt:**

> @"Attached file 4" Okay, that is the assessment result that I got and provide you. Please verify these taken is sure to resolve all the issues or vulnerability or optimization issues.
>
> Finally, proper test and verify the things with proper regression testing, and then provide the or end the conversation

### Result

The first review led to Milestone 7, covering setup safety, authentication hardening, and listing improvements.

---

## Prompt 10

**Topic:** Fix the second review

**Attachments:**

- Attached file 5: [Review of the second version](attachments/5-second-review.md)

**Prompt:**

> @"Attached file 5" I have shared with you. And on that review, the main analyze the main issue that reduces the number and cut the number and resolve all that issues properly and completely, and then provide the proper test and verify it before completing the conservation. And ensure while writing the code, all code quality checks are properly passed before returning anything to me or completing the task.
>
> use the /superpowers:using-superpowers and code quality standard while resolving the issues and perform testing regression testing and verification to ensure full 100% results in review

### Result

The second review led to Milestone 8, covering the search-reset regression, Node requirements, and clarifications to the surge design.

---

## Prompt 11

**Topic:** Payment recovery in the design

**Prompt:**

> Surge pricing design	24/25	−1 for an undefined recovery path when the API crashes after persisting the trip but before sending the payment request.
>
>
> Kea ye actualissue ha properly analyze karo and agr proper issue ha jsi se assement ke marking men cutting ho skate then properly resolve it ?Surge pricing design	24/25	−1 for an undefined recovery path when the API crashes after persisting the trip but before sending the payment request.
>
>
>
>
> and message language men explain kren

### Result

The payment recovery gap became Milestone 9, covering the case where a trip is saved before the payment request is sent.

---

## Prompt 12

**Topic:** Explain test results and add Swagger

**Prompt:**

> [pasted terminal output: all tests passing in Docker]
>
> in the system their no swagger implmented in the system so the reviewer is not able to properly test the api the only way is to run the the test cases so properly fix that by implmenting the swagger

### Result

Milestone 10 covered interpreting the Docker test output and adding Swagger for manual API testing.

---

