# MAD1 Question Extraction Manual Review

Generated: 2026-12-09T03:22:20.837Z

Read-only API source: http://localhost:5050/api/v1

## Paper Summary

| Paper | Status | Persisted rows | Review flag | Text/page mismatch | Choice option issues | Number collisions | Official answer not visible on cited page |
|---|---|---:|---:|---:|---:|---:|---:|
| MAD-1 Quiz 1 | COMPLETED | 11 | 6 | 0 | 2 | 2 | 0 |
| MAD-1 Quiz 2 | COMPLETED | 12 | 9 | 0 | 1 | 0 | 0 |
| MAD-1 End-Term | COMPLETED | 21 | 14 | 0 | 4 | 4 | 0 |

## Questions Requiring Attention

### MAD-1 Quiz 1

#### Record cmxf3pwuj000lsuz4er38l5qp | printed Question 12 | record number 1 | page 10
- Type/marks: NAT / 2
- Review flag: false; answer provenance: OFFICIAL
- Issues: record questionNumber collision
- Question text: Suppose you have a document which contains only lower case alphabets. How many bits are required to encode a character such that the size of the document is minimum? ( The document contains all lower case alphabets. Code for each alphabet should be of the same length )
- Options: []
- Official answer: "5"; values visible on cited page: true

#### Record cmxf3pu6o0001suz46c6jjqtc | printed Question 1 | record number 1 | page 1
- Type/marks: MCQ / 2
- Review flag: true; answer provenance: UNVERIFIED
- Issues: missing/blank option A; missing/blank option B; missing/blank option C; missing/blank option D; record questionNumber collision; needsReview=true; answer unverified
- Question text: Which of the following pairs correctly identifies one block-level element and one inline element?
- Options: [{"text":"","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]

#### Record cmxf3puob0003suz4djujazqr | printed Question 3 | record number 3 | page 3
- Type/marks: MCQ / 4
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; fewer than two extracted options; needsReview=true; answer unverified
- Question text: Consider the following HTML and Python flask code. Assume that the Flask app is running at http://127.0.0.1:5000. Based on the above data, answer the given subquestions. What will be the rendered output for the following input in the form?
- Options: []

#### Record cmxf3pv5e0007suz499n2cw5k | printed Question 5 | record number 5 | page 4
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: OFFICIAL
- Issues: question references missing code/figure/data; inspect full source context; option A not found on cited page; option B not found on cited page; option C not found on cited page; option D not found on cited page; needsReview=true
- Question text: Consider the following Flask code. File name: app.py
- Options: [{"text":"Result: 42","label":"A"},{"text":"Result: 13","label":"B"},{"text":"Result: 7","label":"C"},{"text":"Result: 12","label":"D"}]
- Official answer: "A"; values visible on cited page: true

#### Record cmxf3pvnm000bsuz40wk5z45k | printed Question 7 | record number 7 | page 6
- Type/marks: UNKNOWN / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; question type UNKNOWN; answer unverified
- Question text: Consider the following Python code.
- Options: []

#### Record cmxf3pvdq0009suz4d1w8w4kd | printed Question 8 | record number 8 | page 7
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; answer unverified
- Question text: Consider the following Python flask code.
- Options: [{"text":"Admin Panel Correct","label":"A"},{"text":"User: admin","label":"B"},{"text":"404 Error","label":"C"},{"text":"Internal Server Error","label":"D"}]

#### Record cmxf3pw4p000fsuz4zarl3uc3 | printed Question 9 | record number 9 | page 8
- Type/marks: MSQ / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; missing/blank option A; missing/blank option C; needsReview=true; answer unverified
- Question text: Consider the following Python Flask code. Select all that apply.
- Options: [{"text":"","label":"A"},{"text":"Correct","label":"B"},{"text":"","label":"C"},{"text":"Correct","label":"D"}]

### MAD-1 Quiz 2

#### Record cmxf3uhz40019suz4p7ms6aap | printed Question 1 | record number 1 | page 1
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; answer unverified
- Question text: Consider the Flask SQLAlchemy data model. What is the output after the following Python code is executed ? (Assume all entries are successfully committed to the database)
- Options: [{"text":"4","label":"A"},{"text":"3","label":"B"},{"text":"2","label":"C"},{"text":"1","label":"D"}]

#### Record cmxf3ui7g001bsuz4ej8ay6i7 | printed Question 2 | record number 2 | page 2
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: needsReview=true; answer unverified
- Question text: Consider the following models: Course and Enrollment corresponding to tables course and enrollment in SQLite database. Based on the model schemas, what relationship do the classes Course and Enrollment share?
- Options: [{"text":"Many-to-Many","label":"A"},{"text":"One-to-Many","label":"B"},{"text":"One-to-One","label":"C"},{"text":"The tables are not at all related","label":"D"}]

#### Record cmxf3uihp001dsuz465scfsh6 | printed Question 3 | record number 3 | page 2
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: AI_GENERATED
- Issues: option B not found on cited page; option C not found on cited page; option D not found on cited page; needsReview=true
- Question text: Which of the following statements is correct?
Statement 1: In Server-Side Rendering (SSR), the client's browser receives a nearly empty HTML skeleton and relies heavily on client-side JavaScript execution to fetch data and construct the Document Object Model (DOM).
Statement 2: Client-Side Rendering (CSR) reduces the immediate processing load on the web server by offloading UI layout rendering tasks to the user's browser engine.
- Options: [{"text":"Both are incorrect","label":"A"},{"text":"Both are correct","label":"B"},{"text":"Only Statement 1 is correct","label":"C"},{"text":"Only Statement 2 is correct","label":"D"}]
- AI suggestion (not official): "D"

#### Record cmxf3uir8001fsuz4v38n74ij | printed Question 4 | record number 4 | page 3
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: missing/blank option A; missing/blank option B; missing/blank option C; missing/blank option D; needsReview=true; answer unverified
- Question text: A recipe webpage needs to display two distinct sections: A list of ingredients where the order does not matter.1. A sequence of cooking steps that must be followed in order.2. Which combination of HTML list container tags is most appropriate for these sections?
- Options: [{"text":"","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]

#### Record cmxf3uj0e001hsuz495jznzcu | printed Question 5 | record number 5 | page 3
- Type/marks: UNKNOWN / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: needsReview=true; question type UNKNOWN; answer unverified
- Question text: Consider the following Python jinja2 templating code.
- Options: []

#### Record cmxf3ujkp001jsuz4ssg900h7 | printed Question 6 | record number 6 | page 4
- Type/marks: MCQ / 5
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; answer unverified
- Question text: Consider the following Flask application structure and code. Which of the following statements about the template rendering behavior is correct?
- Options: [{"text":"Nothing will be rendered in place of x","label":"A"},{"text":"0","label":"B"},{"text":"1","label":"C"},{"text":"2","label":"D"}]

#### Record cmxf3ujz0001lsuz4mvxzowic | printed Question 8 | record number 8 | page 6
- Type/marks: MCQ / 2
- Review flag: true; answer provenance: UNVERIFIED
- Issues: needsReview=true; answer unverified
- Question text: In the context of asynchronous updates, which of the following statements is correct?
- Options: [{"text":"Sends a PUT request to update data using form format.","label":"A"},{"text":"Sends a PUT request using JSON encoding.","label":"B"},{"text":"Sends a GET request to retrieve user information.","label":"C"},{"text":"Sends a DELETE request to remove user data.","label":"D"}]

#### Record cmxf3uk9b001nsuz42l3t7ya6 | printed Question 9 | record number 9 | page 6
- Type/marks: MCQ / 4
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; answer unverified
- Question text: Consider the following Flask RESTful API code.
- Options: [{"text":"It updates a web page without reloading the whole page","label":"A"},{"text":"It leads to better user experience as it involves quick response on the main page with minimal data to refresh","label":"B"},{"text":"Both It updates a web page without reloading the whole page and It leads to better user experience as it involves quick response on the main page with minimal data to refresh are correct","label":"C"},{"text":"None of these","label":"D"}]

#### Record cmxf3ukpo001rsuz4c48rue9g | printed Question 11 | record number 11 | page 8
- Type/marks: MSQ / 4
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; fewer than two extracted options; needsReview=true; answer unverified
- Question text: Consider the following Flask app code. The above flask app is running on "http://127.0.0.1:5000". Which of the following commands will return a runtime error? Select all that apply.
- Options: []

### MAD-1 End-Term

#### Record cmxf3wply0033suz4u0olxhpr | printed 16 | record number 1 | page 10
- Type/marks: MCQ / 3
- Review flag: false; answer provenance: OFFICIAL
- Issues: record questionNumber collision
- Question text: What does the following curl command do?
- Options: [{"text":"Sends a POST request to retrieve authentication data.","label":"A"},{"text":"Sends a POST request to send form data.","label":"B"},{"text":"Sends a POST request to send JSON data.","label":"C"},{"text":"Sends a POST request to retrieve user credentials.","label":"D"}]
- Official answer: ["B"]; values visible on cited page: true

#### Record cmxf3wm84002dsuz4mmniudpr | printed Question 1 | record number 1 | page 1
- Type/marks: MCQ / 2
- Review flag: true; answer provenance: UNVERIFIED
- Issues: record questionNumber collision; needsReview=true; answer unverified
- Question text: Which of the following is the correct match between Column A and Column B?
- Options: [{"text":"1-B, 2-D, 3-E, 4-A, 5-C","label":"A"},{"text":"1-B, 2-A, 3-E, 4-D, 5-C","label":"B"},{"text":"1-A, 2-D, 3-E, 4-B, 5-C","label":"C"},{"text":"1-B, 2-D, 3-C, 4-A, 5-E","label":"D"}]

#### Record cmxf3wpux0035suz43e0p8opr | printed 17 | record number 2 | page 11
- Type/marks: MCQ / 3
- Review flag: false; answer provenance: OFFICIAL
- Issues: record questionNumber collision
- Question text: Which of the following statements are correct for the statements below? Statement 1: Accessing the URL: http://127.0.0.1:5000 directly in the browser makes a POST request. Statement 2: Clicking on the Submit button will invoke the GET request method.
- Options: [{"text":"Both statements are correct.","label":"A"},{"text":"Both statements are incorrect.","label":"B"},{"text":"Statement 1 is incorrect, but statement 2 is correct.","label":"C"},{"text":"Statement 2 is incorrect, but statement 1 is correct.","label":"D"}]
- Official answer: ["B"]; values visible on cited page: true

#### Record cmxf3wmro002fsuz4sehkgjqd | printed Question 2 | record number 2 | page 1
- Type/marks: MCQ / 2
- Review flag: true; answer provenance: UNVERIFIED
- Issues: option B not found on cited page; option C not found on cited page; option D not found on cited page; record questionNumber collision; needsReview=true; answer unverified
- Question text: Logging is typically used for what purpose?
- Options: [{"text":"detect unusual activity on the server.","label":"A"},{"text":"block unauthorized access.","label":"B"},{"text":"enforce HTTPS connections.","label":"C"},{"text":"convert HTTP to HTTPS.","label":"D"}]

#### Record cmxf3wq3h0037suz4b5r0wsd3 | printed 18 | record number 3 | page 12
- Type/marks: MSQ / 2
- Review flag: true; answer provenance: OFFICIAL
- Issues: fewer than two extracted options; missing/blank option A; needsReview=true
- Question text: Which of the following statements are true in the context of HTML forms? Select all that apply.
- Options: [{"text":"","label":"A"}]
- Official answer: ["A"]; values visible on cited page: true

#### Record cmxf3wmzh002hsuz4sci3k629 | printed Question 4 | record number 4 | page 2
- Type/marks: MCQ / 2
- Review flag: true; answer provenance: AI_GENERATED
- Issues: needsReview=true
- Question text: What is the purpose of the primary_key=True attribute in a SQLAlchemy model?
- Options: [{"text":"It allows duplicate values in the column","label":"A"},{"text":"It uniquely identifies each row in the table","label":"B"},{"text":"It automatically creates foreign key relationships","label":"C"},{"text":"It makes the column optional","label":"D"}]
- AI suggestion (not official): "B"

#### Record cmxf3wn92002jsuz48jpkrmdk | printed Question 5 | record number 5 | page 3
- Type/marks: MSQ / 3
- Review flag: true; answer provenance: AI_GENERATED
- Issues: missing/blank option B; missing/blank option C; needsReview=true
- Question text: Which of the following statements are correct regarding git? Select all that apply.
- Options: [{"text":"Files in the staging area can be committed.","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"Git can be used only online.","label":"D"},{"text":"Git branches are pointers to commits.","label":"E"}]
- AI suggestion (not official): ["A","E"]

#### Record cmxf3wnh6002lsuz4f0sfph4b | printed Question 6 | record number 6 | page 3
- Type/marks: UNKNOWN / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; question type UNKNOWN; answer unverified
- Question text: Consider the following Python Flask code.
- Options: []

#### Record cmxf3wnp6002nsuz4kkjusvei | printed Question 7 | record number 7 | page 4
- Type/marks: MSQ / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; answer unverified
- Question text: Consider the following Python Flask code. Select all that apply.
- Options: [{"text":"Correct","label":"A"},{"text":"quizspacee.com","label":"B"},{"text":"Correct","label":"C"},{"text":"E Correct","label":"D"}]

#### Record cmxf3wo78002rsuz45ooq833k | printed Question 9 | record number 9 | page 6
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: OFFICIAL
- Issues: needsReview=true
- Question text: Consider the Flask SQLAlchemy data model.
- Options: [{"text":"1","label":"A"},{"text":"2","label":"B"},{"text":"3","label":"C"},{"text":"4","label":"D"}]
- Official answer: ["B"]; values visible on cited page: true

#### Record cmxf3wofq002tsuz42qmlfcpi | printed Question 10 | record number 10 | page 6
- Type/marks: UNKNOWN / 3
- Review flag: true; answer provenance: UNVERIFIED
- Issues: needsReview=true; question type UNKNOWN; answer unverified
- Question text: You write an algorithm to sort N numbers (stored in an array a[0] to a[N-1]) as follows:
Algorithm steps:
i. Search through the list of numbers to find the lowest number - say it is position "i"
ii. Move a[i-1] to a[i], a[i-2] to a[i-1] etc, till a[0] to a[1]
iii. Place the original a[i] in position 0
iv. Repeat the above steps but now starting from position 1 to N-1, then 2 to N-1
- Options: []

#### Record cmxf3wow2002xsuz4yf2heyhe | printed Question 12 | record number 12 | page 8
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: OFFICIAL
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true
- Question text: Consider the following Python Jinja2 template code.
- Options: [{"text":"python main.py MAD1 MAD2 MAD1 Project MAD2 Project","label":"A"},{"text":"python main.py MAD1 MAD2 MAD1_Project MAD2_Project","label":"B"},{"text":"python main.py \"MAD1 MAD2 MAD1 Project MAD2 Project\"","label":"C"},{"text":"python main.py MAD1 MAD2 \"MAD1 Project\" \"MAD2 Project\"","label":"D"}]
- Official answer: "D"; values visible on cited page: true

#### Record cmxf3wp5c002zsuz4dl6ef3nn | printed Question 13 | record number 13 | page 8
- Type/marks: MCQ / 3
- Review flag: false; answer provenance: OFFICIAL
- Issues: option B not found on cited page; option C not found on cited page; option D not found on cited page
- Question text: Which of the following is the correct flask_login code snippet to register a user as logged in for the current session?
- Options: [{"text":"login_user(user.id)","label":"A"},{"text":"login_user(user)","label":"B"},{"text":"login_user(user.name)","label":"C"},{"text":"login_user(user.name and user.password)","label":"D"}]
- Official answer: "B"; values visible on cited page: true

#### Record cmxf3wpdv0031suz453awdmll | printed Question 14 | record number 14 | page 9
- Type/marks: MCQ / 3
- Review flag: true; answer provenance: OFFICIAL
- Issues: question references missing code/figure/data; inspect full source context; missing/blank option B; missing/blank option C; missing/blank option D; needsReview=true
- Question text: Consider the following HTML code snippet (without any CSS styling). Which of the following statements correctly describes how the elements will be displayed by default in a browser?
- Options: [{"text":"The content of all elements will appear on the same line as they are inline elements.","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]
- Official answer: "C"; values visible on cited page: true

#### Record cmxf3wqkc003bsuz4wyfebw7n | printed Question 21 | record number 21 | page 15
- Type/marks: UNKNOWN / 4
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; needsReview=true; question type UNKNOWN; answer unverified
- Question text: Consider the following HTML templates and Python Flask code.
- Options: [{"text":"====== 1 passed, 1 deselected in 0.02s =========","label":"A"},{"text":"====== 1 passed, 2 deselected in 0.02s =========","label":"B"},{"text":"====== 1 failed, 1 deselected in 0.02s =========","label":"C"},{"text":"====== 1 failed, 2 deselected in 0.02s =========","label":"D"}]

#### Record cmxf3wqt3003dsuz4f3yvst7p | printed Question 23 | record number 23 | page 16
- Type/marks: MCQ / 5
- Review flag: true; answer provenance: UNVERIFIED
- Issues: question references missing code/figure/data; inspect full source context; option A not found on cited page; option B not found on cited page; option C not found on cited page; option D not found on cited page; needsReview=true; answer unverified
- Question text: Consider the following flask application "app.py" given below.
- Options: [{"text":"Static folder verified: /assets","label":"A"},{"text":"Static folder verified: /public","label":"B"},{"text":"Invalid argument","label":"C"},{"text":"None of these","label":"D"}]

#### Record cmxf3wra5003hsuz470iwllc4 | printed Question 25 | record number 25 | page 18
- Type/marks: MSQ / 4
- Review flag: true; answer provenance: UNVERIFIED
- Issues: missing/blank option A; missing/blank option B; missing/blank option C; missing/blank option D; needsReview=true; answer unverified
- Question text: Select all that apply.
- Options: [{"text":"","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]

## Automated Check Limits

- Exact text comparison uses whitespace-normalized selectable text, not image OCR.
- Code/diagram references are flagged when the cited selectable page has no recognizable accompanying artifact; manual PDF inspection remains authoritative.
- Repeated printed numbers may be legitimate subparts. A collision is listed, not automatically treated as an extraction duplicate.
- No question, option, answer, or expected question count is inferred by this audit.
