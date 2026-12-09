# MAD-1 PYQ Ingestion and E2E Test Report

Generated: 2026-12-08T20:10:31.603Z
API base: http://localhost:5050/api/v1
Dedicated test session: mad1-pyq-e2e-2026-12-08T20-09-22-814Z
Ingestion key configured: yes

## Paper Status

| Paper | Type | Date | Upload | Processing | Validation | Document ID | Source numbering markers (heuristic) | Extraction entries | Unique question rows |
|---|---|---|---|---|---|---|---|---|---|
| MAD-1 Quiz 1 | QUIZ | 2026-07-19 | REUSED_EXISTING_MATCH | COMPLETED | COMPLETED_WITH_WARNINGS | cmxf3iu770000suo1eqogcxjt | 13 | 12 | 11 |
| MAD-1 Quiz 2 | QUIZ | 2026-08-16 | REUSED_EXISTING_MATCH | COMPLETED | COMPLETED_WITH_WARNINGS | cmxf3ktgo000psuo1ubyhjgn8 | 13 | 12 | 12 |
| MAD-1 End-Term | END_TERM | 2026-05-10 | REUSED_EXISTING_MATCH | COMPLETED | COMPLETED_WITH_WARNINGS | cmxf3li5z001csuo1i7qqcd20 | 25 | 21 | 21 |

## Extraction Observations

### MAD-1 Quiz 1

- Processing: COMPLETED
- Validation: COMPLETED_WITH_WARNINGS
- Pages: 11
- Extraction entries before stable-key upsert: 12
- Unique persisted question rows: 11
- Rejected extraction entries: 1
- Pages needing review: none reported
- Source numbering inspection: selectable-text markers span 1 to 13; markers may include subparts or incidental mentions and are not a verified expected count.
- Difference from marker-based count (not a verified expected count): -2 unique rows.
- Stable-key duplicate suppression: 1 extraction entries mapped to existing question rows.
- QQuestion 1 (record 1), page 1, MCQ, 2 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: true/false; official answer page check: not applicable.
  - Text: Which of the following pairs correctly identifies one block-level element and one inline element?
  - Options: [{"text":"","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]
  - AI explanation: The user asks to identify a pair consisting of one block-level element and one inline element. However, the option texts for the question in the provided context are blank (Options A, B, C, D have empty text fields). Since the specific choices and their contents are not available in the retrieved course context, a reliable solution cannot be determined.
- QQuestion 12 (record 1), page 10, NAT, 2 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: true/false; official answer page check: true.
  - Text: Suppose you have a document which contains only lower case alphabets. How many bits are required to encode a character such that the size of the document is minimum? ( The document contains all lower case alphabets. Code for each alphabet should be of the same length )
  - Options: []
  - AI explanation: There are 26 lower case alphabets in the English alphabet (a-z). To encode $N$ distinct characters using a fixed-length binary code, the number of bits $b$ required must satisfy the inequality $2^b \ge N$. Substituting $N = 26$, we get $2^b \ge 26$. Since $b$ must be an integer, testing values gives $2^4 = 16$ (which is less than 26) and $2^5 = 32$ (which is greater than or equal to 26). Therefore, a minimum of 5 bits is required to uniquely represent each of the 26 lower case alphabets with codes of the same length.
  - Stored official answer: "5"
- QQuestion 13 (record 2), page 11, MCQ, 5 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Which of the following students is classified as "Pass" by the template?
  - Options: [{"text":"Alice","label":"A"},{"text":"Bob","label":"B"},{"text":"Kittu","label":"C"},{"text":"Carol","label":"D"}]
  - AI explanation: Based on the official answer provided for the question 'Which of the following students is classified as 'Pass' by the template?', the correct option is C, which corresponds to Kittu. The retrieved context from MAD-1 Quiz 1 (19 July 2026, page 11) lists the question and options, where C is Kittu.
  - Stored official answer: "C"
- QQuestion 3 (record 3), page 3, MCQ, 4 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following HTML and Python flask code. Assume that the Flask app is running at http://127.0.0.1:5000. Based on the above data, answer the given subquestions. What will be the rendered output for the following input in the form?
  - Options: []
  - AI explanation: The provided question text refers to HTML and Python Flask code and an input form, but neither the code, the form input, nor the options are present in the retrieved course context. Without the necessary code and input data, it is impossible to determine the rendered output reliably.
- QQuestion 4 (record 4), page 4, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: A web server has an outgoing bandwidth of 6 Gbps, and each client requires 2 Mbps. What is the maximum number of concurrent requests allowed? (Use: 1KB= 1000Bytes, 1MB=1000KB and so on.)
  - Options: [{"text":"3","label":"A"},{"text":"30","label":"B"},{"text":"3000","label":"C"},{"text":"300","label":"D"}]
  - AI explanation: To find the maximum number of concurrent requests allowed, divide the total outgoing bandwidth of the web server by the bandwidth required per client. Outgoing bandwidth = 6 Gbps = 6,000 Mbps. Bandwidth per client = 2 Mbps. Calculation: 6,000 Mbps / 2 Mbps = 3,000 concurrent requests. Thus, option C is correct. Distractors: A (3), B (30), and D (300) are incorrect due to orders-of-magnitude calculation errors.
  - Stored official answer: "C"
- QQuestion 5 (record 5), page 4, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Consider the following Flask code. File name: app.py
  - Options: [{"text":"Result: 42","label":"A"},{"text":"Result: 13","label":"B"},{"text":"Result: 7","label":"C"},{"text":"Result: 12","label":"D"}]
  - AI explanation: The user provided an MCQ question referencing Flask code, but the supplied course context does not contain the actual source code or question details needed to derive the correct output. The official answer is given as 'A' (Result: 42), but without the code snippet, a complete explanation and calculation steps cannot be verified from the context.
  - Stored official answer: "A"
- QQuestion 7 (record 7), page 6, UNKNOWN, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Python code.
  - Options: []
  - AI explanation: The provided course context mentions Question 7 from MAD-1 Quiz 1 (19 July 2026), but the snippet cuts off immediately after 'Consider the following Python code.' and does not include the code snippet, options, or an official answer. Therefore, a reliable solution cannot be determined from the available context.
- QQuestion 8 (record 8), page 7, MCQ, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Python flask code.
  - Options: [{"text":"Admin Panel Correct","label":"A"},{"text":"User: admin","label":"B"},{"text":"404 Error","label":"C"},{"text":"Internal Server Error","label":"D"}]
  - AI explanation: The provided context mentions several questions beginning with 'Consider the following Python flask code,' but none of them contain the specific code snippet, choices, or complete question text needed to determine a reliable answer. Therefore, no correct option can be derived from the available context.
- QQuestion 9 (record 9), page 8, MSQ, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Python Flask code. Select all that apply.
  - Options: [{"text":"","label":"A"},{"text":"Correct","label":"B"},{"text":"","label":"C"},{"text":"Correct","label":"D"}]
  - AI explanation: The provided context contains only the question stem and the official option labels (B and D are marked correct in the context source 'MAD-1 Quiz 1 - 19 July 2026'), but it does not include the actual Python Flask code snippet, the option text, or enough context to independently derive a reliable solution.
- QQuestion 10 (record 10), page 9, MSQ, 3 marks; answer source: AI_GENERATED; current answer source: AI_GENERATED; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Python Jinja2 template code. Select all that apply.
  - Options: [{"text":"python main.py MAD1 MAD2 MAD1_ Project MAD2_ Project","label":"A"},{"text":"python main.py MAD1 MAD2 MAD1_Project MAD2_Project Correct","label":"B"},{"text":"python main.py \"MAD1 MAD2 MAD1_Project MAD2_Project\"","label":"C"},{"text":"python main.py MAD1 MAD2 \"MAD1_Project\" \"MAD2_Project\" Correct","label":"D"}]
  - AI explanation: The question asks to select all that apply regarding Python Jinja2 template code execution or command-line arguments. Based on the official quiz source 'MAD-1 Quiz 1 - 19 July 2026, page 9', the correct choices for this question are B and D, which correspond to 'python main.py MAD1 MAD2 MAD1_Project MAD2_Project Correct' and 'python main.py MAD1 MAD2 "MAD1_Project" "MAD2_Project" Correct' respectively.
  - Stored AI-generated suggestion (not official): ["B","D"]
- QQuestion 11 (record 11), page 9, NAT, 3 marks; answer source: AI_GENERATED; current answer source: AI_GENERATED; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Suppose a client machine C is communicating with a data center D located 12,500 km away from C. Assume that the TCP connection has been established and is kept alive. Calculate the RTT (Round trip time) in ms for an HTTP request. (Assume speed of light in cable is 2e8 m/s).
  - Options: []
  - AI explanation: To calculate the Round Trip Time (RTT) for an HTTP request when the TCP connection is already established, we need to account for the time it takes for a packet to travel from the client to the data center and back (one round trip). 

1. Distance ($d$) = 12,500 km = $12,500 \times 10^3$ meters = $1.25 \times 10^7$ meters.
2. Speed of light in the cable ($v$) = $2 \times 10^8$ m/s.
3. One-way propagation delay ($t_{one-way}$) = $\frac{d}{v} = \frac{1.25 \times 10^7 \text{ m}}{2 \times 10^8 \text{ m/s}} = 0.0625$ seconds.
4. Since RTT is the time for a round trip (client to server and server back to client), RTT = $2 \times t_{one-way} = 2 \times 0.0625 \text{ s} = 0.125$ seconds.
5. Convert seconds to milliseconds: $0.125 \text{ s} \times 1000 \text{ ms/s} = 125$ ms.
  - Stored AI-generated suggestion (not official): "125"
- Error: One or more stored questions need manual source review.

### MAD-1 Quiz 2

- Processing: COMPLETED
- Validation: COMPLETED_WITH_WARNINGS
- Pages: 9
- Extraction entries before stable-key upsert: 12
- Unique persisted question rows: 12
- Rejected extraction entries: 1
- Pages needing review: none reported
- Source numbering inspection: selectable-text markers span 1 to 13; markers may include subparts or incidental mentions and are not a verified expected count.
- Difference from marker-based count (not a verified expected count): -1 unique rows.
- Stable-key duplicate suppression: 0 extraction entries mapped to existing question rows.
- QQuestion 1 (record 1), page 1, MCQ, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the Flask SQLAlchemy data model. What is the output after the following Python code is executed ? (Assume all entries are successfully committed to the database)
  - Options: [{"text":"4","label":"A"},{"text":"3","label":"B"},{"text":"2","label":"C"},{"text":"1","label":"D"}]
  - AI explanation: The retrieved course context mentions the question regarding the Flask SQLAlchemy data model, but the specific code snippet, database entries, and query details are missing from the provided context. Therefore, a reliable solution cannot be determined from the available text.
- QQuestion 2 (record 2), page 2, MCQ, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following models: Course and Enrollment corresponding to tables course and enrollment in SQLite database. Based on the model schemas, what relationship do the classes Course and Enrollment share?
  - Options: [{"text":"Many-to-Many","label":"A"},{"text":"One-to-Many","label":"B"},{"text":"One-to-One","label":"C"},{"text":"The tables are not at all related","label":"D"}]
  - AI explanation: In standard relational database models and ORMs like Flask-SQLAlchemy, an Enrollment table typically links students and courses, where a single Course can have multiple Enrollments (students enrolled in it), and each Enrollment entry points to one specific Course. This establishes a One-to-Many relationship between Course and Enrollment (one course can have many enrollments). The other options (Many-to-Many, One-to-One, or Not related) do not accurately describe the standard hierarchical relationship between a parent entity like Course and a child association entity like Enrollment in this context.
- QQuestion 3 (record 3), page 2, MCQ, 3 marks; answer source: AI_GENERATED; current answer source: AI_GENERATED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Which of the following statements is correct?
Statement 1: In Server-Side Rendering (SSR), the client's browser receives a nearly empty HTML skeleton and relies heavily on client-side JavaScript execution to fetch data and construct the Document Object Model (DOM).
Statement 2: Client-Side Rendering (CSR) reduces the immediate processing load on the web server by offloading UI layout rendering tasks to the user's browser engine.
  - Options: [{"text":"Both are incorrect","label":"A"},{"text":"Both are correct","label":"B"},{"text":"Only Statement 1 is correct","label":"C"},{"text":"Only Statement 2 is correct","label":"D"}]
  - AI explanation: Statement 1 describes Client-Side Rendering (CSR) rather than Server-Side Rendering (SSR). In SSR, the server generates the full HTML content and sends a fully rendered page to the client's browser, whereas in CSR the browser receives a nearly empty HTML skeleton and relies on JavaScript to fetch data and build the DOM. Statement 2 is correct because Client-Side Rendering (CSR) indeed shifts the burden of UI rendering from the web server to the user's browser, thereby reducing the server's processing load. Therefore, only Statement 2 is correct.
  - Stored AI-generated suggestion (not official): "D"
- QQuestion 4 (record 4), page 3, MCQ, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: A recipe webpage needs to display two distinct sections: A list of ingredients where the order does not matter.1. A sequence of cooking steps that must be followed in order.2. Which combination of HTML list container tags is most appropriate for these sections?
  - Options: [{"text":"","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]
  - AI explanation: In HTML, an unordered list where the order does not matter uses the `<ul>` tag, and an ordered sequence of steps where the order matters uses the `<ol>` tag. Therefore, the most appropriate combination of list container tags for ingredients and cooking steps is `<ul>` for the ingredients and `<ol>` for the steps. However, since the specific option text for choices A, B, C, and D is missing from the provided context, the exact choice label cannot be definitively resolved.
- QQuestion 5 (record 5), page 3, UNKNOWN, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Python jinja2 templating code.
  - Options: []
  - AI explanation: The provided student prompt mentions 'Consider the following Python jinja2 templating code', but the subsequent code snippet or question details and options are incomplete in the retrieved context. Because the core question text and choices are missing, a reliable solution cannot be determined.
- QQuestion 6 (record 6), page 4, MCQ, 5 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Flask application structure and code. Which of the following statements about the template rendering behavior is correct?
  - Options: [{"text":"Nothing will be rendered in place of x","label":"A"},{"text":"0","label":"B"},{"text":"1","label":"C"},{"text":"2","label":"D"}]
  - AI explanation: The provided context mentions the question text and options from the quiz, but does not include the actual Flask application structure, code, or template snippet required to determine what is rendered in place of x. Without the necessary code snippet from the exam context, a reliable solution cannot be derived.
- QQuestion 8 (record 8), page 6, MCQ, 2 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: In the context of asynchronous updates, which of the following statements is correct?
  - Options: [{"text":"Sends a PUT request to update data using form format.","label":"A"},{"text":"Sends a PUT request using JSON encoding.","label":"B"},{"text":"Sends a GET request to retrieve user information.","label":"C"},{"text":"Sends a DELETE request to remove user data.","label":"D"}]
  - AI explanation: The retrieved context contains the question text but does not provide the specific code snippet or option details required to distinguish between options A and B regarding the exact request format for asynchronous updates. Without the accompanying code snippet or explicit course material defining this specific asynchronous update implementation, a reliable solution cannot be determined.
- QQuestion 9 (record 9), page 6, MCQ, 4 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: NOT_GENERATED; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Flask RESTful API code.
  - Options: [{"text":"It updates a web page without reloading the whole page","label":"A"},{"text":"It leads to better user experience as it involves quick response on the main page with minimal data to refresh","label":"B"},{"text":"Both It updates a web page without reloading the whole page and It leads to better user experience as it involves quick response on the main page with minimal data to refresh are correct","label":"C"},{"text":"None of these","label":"D"}]
- QQuestion 10 (record 10), page 7, NAT, 2 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: NOT_GENERATED; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: A magnetic disk can spin only in one direction with a constant speed of 6000rpm. What is the maximum delay (worst-case latency) before data transfer starts (in milliseconds)?
  - Options: []
  - Stored official answer: "10"
- QQuestion 11 (record 11), page 8, MSQ, 4 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Flask app code. The above flask app is running on "http://127.0.0.1:5000". Which of the following commands will return a runtime error? Select all that apply.
  - Options: []
  - AI explanation: The retrieved course context mentions the question text from MAD-1 Quiz 2, but the actual Flask app code, options, and commands are missing from the provided text. Therefore, it is impossible to determine which commands will return a runtime error.
- QQuestion 12 (record 12), page 9, MSQ, 2 marks; answer source: AI_GENERATED; current answer source: AI_GENERATED; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Which of the following statements is/are true about Document Object Model (DOM)? Select all that apply.
  - Options: [{"text":"It is the programming interface for web documents.","label":"A"},{"text":"It is the abstract model of the document.","label":"B"},{"text":"Its structure is rigid and cannot be changed once created.","label":"C"},{"text":"It can only be manipulated with the help of JavaScript.","label":"D"}]
  - AI explanation: The Document Object Model (DOM) is a programming interface for web documents (making option A true) and represents the page so that programs can change the document structure, style, and content, serving as an abstract model of the document (making option B true). Option C is incorrect because the DOM structure is dynamic and can be easily modified, added to, or removed using scripts. Option D is incorrect because languages other than JavaScript (such as Python or other browser automation tools/extensions) can also interact with or manipulate the DOM.
  - Stored AI-generated suggestion (not official): ["A","B"]
- QQuestion 13 (record 13), page 9, NAT, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: NOT_GENERATED; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: An e-commerce web application stores user shopping cart information as server-side session state. Each active user session occupies an average of 4 KB of memory. During a flash sale, the application is expected to handle 1.5 million concurrent active sessions, all stored in a centralized Redis cache server. What is the minimum RAM capacity (in GB) required solely to store these session states? (Assume that 1000B=1KB, 1000KB=1MB and so on)
  - Options: []
  - Stored official answer: "6"
- Error: One or more stored questions need manual source review.

### MAD-1 End-Term

- Processing: COMPLETED
- Validation: COMPLETED_WITH_WARNINGS
- Pages: 19
- Extraction entries before stable-key upsert: 21
- Unique persisted question rows: 21
- Rejected extraction entries: 2
- Pages needing review: none reported
- Source numbering inspection: selectable-text markers span 1 to 25; markers may include subparts or incidental mentions and are not a verified expected count.
- Difference from marker-based count (not a verified expected count): -4 unique rows.
- Stable-key duplicate suppression: 0 extraction entries mapped to existing question rows.
- QQuestion 1 (record 1), page 1, MCQ, 2 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: true/false; official answer page check: not applicable.
  - Text: Which of the following is the correct match between Column A and Column B?
  - Options: [{"text":"1-B, 2-D, 3-E, 4-A, 5-C","label":"A"},{"text":"1-B, 2-A, 3-E, 4-D, 5-C","label":"B"},{"text":"1-A, 2-D, 3-E, 4-B, 5-C","label":"C"},{"text":"1-B, 2-D, 3-C, 4-A, 5-E","label":"D"}]
  - AI explanation: The provided course context contains Question 1 ("Which of the following is the correct match between Column A and Column B?") and lists the options, but it does not supply the actual contents of Column A and Column B (the matching pairs) or an official answer. Without the text or definitions for the items in the columns, a reliable solution cannot be determined from the context alone. Therefore, no suggested answer can be given and human review is required.
- Q16 (record 1), page 10, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: true/false; official answer page check: true.
  - Text: What does the following curl command do?
  - Options: [{"text":"Sends a POST request to retrieve authentication data.","label":"A"},{"text":"Sends a POST request to send form data.","label":"B"},{"text":"Sends a POST request to send JSON data.","label":"C"},{"text":"Sends a POST request to retrieve user credentials.","label":"D"}]
  - AI explanation: The official answer is B, indicating that the command sends a POST request to send form data. The context mentions this question from the MAD-1 End-Term exam (page 10), but does not provide the exact curl command snippet itself. Based on the official answer provided as authoritative, option B is correct.
  - Stored official answer: ["B"]
- QQuestion 2 (record 2), page 1, MCQ, 2 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: NOT_GENERATED; source text match: yes; duplicate number/text: true/false; official answer page check: not applicable.
  - Text: Logging is typically used for what purpose?
  - Options: [{"text":"detect unusual activity on the server.","label":"A"},{"text":"block unauthorized access.","label":"B"},{"text":"enforce HTTPS connections.","label":"C"},{"text":"convert HTTP to HTTPS.","label":"D"}]
- Q17 (record 2), page 11, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: true/false; official answer page check: true.
  - Text: Which of the following statements are correct for the statements below? Statement 1: Accessing the URL: http://127.0.0.1:5000 directly in the browser makes a POST request. Statement 2: Clicking on the Submit button will invoke the GET request method.
  - Options: [{"text":"Both statements are correct.","label":"A"},{"text":"Both statements are incorrect.","label":"B"},{"text":"Statement 1 is incorrect, but statement 2 is correct.","label":"C"},{"text":"Statement 2 is incorrect, but statement 1 is correct.","label":"D"}]
  - AI explanation: Statement 1 is incorrect because simply entering a URL into a web browser's address bar and pressing Enter makes a GET request by default, not a POST request. Statement 2 is also incorrect because clicking a standard HTML form Submit button invokes whatever method is specified in the form's 'method' attribute (typically POST if submitting form data), rather than automatically defaulting to GET unless explicitly defined. Therefore, both statements are incorrect, matching option B.
  - Stored official answer: ["B"]
- Q18 (record 3), page 12, MSQ, 2 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Which of the following statements are true in the context of HTML forms? Select all that apply.
  - Options: [{"text":"","label":"A"}]
  - AI explanation: The provided context truncates the question text and options for Question 18, showing only 'A.' as the option. Based on the official answer provided in the context, option 'A' is correct. However, because the actual text and remaining options are missing from the retrieved context, the underlying concept of HTML forms (such as form methods like GET and POST, input elements, and submission behavior) cannot be fully elaborated.
  - Stored official answer: ["A"]
- QQuestion 4 (record 4), page 2, MCQ, 2 marks; answer source: AI_GENERATED; current answer source: AI_GENERATED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: What is the purpose of the primary_key=True attribute in a SQLAlchemy model?
  - Options: [{"text":"It allows duplicate values in the column","label":"A"},{"text":"It uniquely identifies each row in the table","label":"B"},{"text":"It automatically creates foreign key relationships","label":"C"},{"text":"It makes the column optional","label":"D"}]
  - AI explanation: In SQLAlchemy (and relational databases in general), a primary key is a column (or set of columns) whose values uniquely identify every row in a table. Therefore, setting primary_key=True designates that column as the table's primary key, ensuring uniqueness and non-nullability for row identification.

- Option A is incorrect because a primary key enforces uniqueness and does not allow duplicate values.
- Option B is correct because the primary key uniquely identifies each row in the table.
- Option C is incorrect because foreign key relationships are established using the `ForeignKey` construct, not `primary_key=True`.
- Option D is incorrect because primary key columns are implicitly non-nullable (optional columns cannot uniquely identify a row).
  - Stored AI-generated suggestion (not official): "B"
- QQuestion 5 (record 5), page 3, MSQ, 3 marks; answer source: AI_GENERATED; current answer source: AI_GENERATED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Which of the following statements are correct regarding git? Select all that apply.
  - Options: [{"text":"Files in the staging area can be committed.","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"Git can be used only online.","label":"D"},{"text":"Git branches are pointers to commits.","label":"E"}]
  - AI explanation: Option A is correct because the staging area (or index) holds the changes that are ready to be included in the next commit. Option E is correct because a Git branch is simply a lightweight moveable pointer to a specific commit. Option D is incorrect because Git is a distributed version control system that can be used entirely offline on a local machine without needing an internet connection. Options B and C are empty in the provided text. Therefore, the correct statements are A and E.
  - Stored AI-generated suggestion (not official): ["A","E"]
- QQuestion 6 (record 6), page 3, UNKNOWN, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Python Flask code.
  - Options: []
  - AI explanation: The provided question text is incomplete and refers to Python Flask code and subquestions that are missing from the retrieved context. Without the specific code snippet, options, or subquestion details, it is not possible to reliably determine a solution.
- QQuestion 7 (record 7), page 4, MSQ, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following Python Flask code. Select all that apply.
  - Options: [{"text":"Correct","label":"A"},{"text":"quizspacee.com","label":"B"},{"text":"Correct","label":"C"},{"text":"E Correct","label":"D"}]
  - AI explanation: The provided context mentions the question text and indicates that options B and D are marked as correct in one of the sources (MAD-1 End-Term - 10 May 2026, page 4), but the actual Python Flask code snippet and full option contents are missing from the retrieved context. Therefore, a reliable determination cannot be made without guessing.
- QQuestion 8 (record 8), page 5, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Consider the following HTML/CSS code. Read the following statements about “index.html” and choose the correct option.
Statement 1: Internal element selector blue will be overridden by ID selector red.
Statement 2: Internal ID selector red will be overridden by inline styling green.
  - Options: [{"text":"Both statements are incorrect.","label":"A"},{"text":"Both statements are correct.","label":"B"},{"text":"Statement 1 is incorrect, but statement 2 is correct.","label":"C"},{"text":"Statement 2 is incorrect, but statement 1 is correct.","label":"D"}]
  - AI explanation: In CSS specificity hierarchy, selectors have different weights determining which styles are applied when rules conflict. Element (tag) selectors have the lowest specificity, ID selectors have higher specificity than element selectors, and inline styles (applied directly on the HTML element via the 'style' attribute) have the highest specificity and override both internal element and ID selectors. Therefore, Statement 1 is correct because an ID selector ('red') overrides an internal element selector ('blue'). Statement 2 is also correct because inline styling ('green') overrides an internal ID selector ('red'). Both statements are correct, matching official option B.
  - Stored official answer: ["B"]
- QQuestion 9 (record 9), page 6, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Consider the Flask SQLAlchemy data model.
  - Options: [{"text":"1","label":"A"},{"text":"2","label":"B"},{"text":"3","label":"C"},{"text":"4","label":"D"}]
  - AI explanation: Based on the official answer provided as 'B', the correct option corresponds to label B. In the context of the quiz question, option B evaluates to '3'. Since the complete code or data model definition is not fully contained in the provided text snippet, we rely on the authoritative official answer 'B'.
  - Stored official answer: ["B"]
- QQuestion 10 (record 10), page 6, UNKNOWN, 3 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: You write an algorithm to sort N numbers (stored in an array a[0] to a[N-1]) as follows:
Algorithm steps:
i. Search through the list of numbers to find the lowest number - say it is position "i"
ii. Move a[i-1] to a[i], a[i-2] to a[i-1] etc, till a[0] to a[1]
iii. Place the original a[i] in position 0
iv. Repeat the above steps but now starting from position 1 to N-1, then 2 to N-1
  - Options: []
  - AI explanation: The provided course context contains the question text from MAD-1 End-Term - 10 May 2026, page 6 (Question 10), but does not provide options, an official answer, or any choices to evaluate. Because the question is incomplete without options and lacks an authoritative answer in the context, a reliable solution cannot be determined.
- QQuestion 11 (record 11), page 7, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Consider the following graph that represents the variation in bandwidth of a network for an entire day (24 hours). Three users were connected to the network at three different times of the day. What is the total data consumed in GigaBytes by all the users in 24 hrs?
  - Options: [{"text":"547.2 GB","label":"A"},{"text":"12 GB","label":"B"},{"text":"43.2 GB","label":"C"},{"text":"345.6 GB","label":"D"}]
  - AI explanation: The official answer provided in the course context for this question is 'C'. Based on the authoritative source 'MAD-1 End-Term - 10 May 2026', the correct option is C (43.2 GB). Since no specific graph or calculation steps were provided in the context to independently derive the value, we rely entirely on the official answer.
  - Stored official answer: "C"
- QQuestion 12 (record 12), page 8, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Consider the following Python Jinja2 template code.
  - Options: [{"text":"python main.py MAD1 MAD2 MAD1 Project MAD2 Project","label":"A"},{"text":"python main.py MAD1 MAD2 MAD1_Project MAD2_Project","label":"B"},{"text":"python main.py \"MAD1 MAD2 MAD1 Project MAD2 Project\"","label":"C"},{"text":"python main.py MAD1 MAD2 \"MAD1 Project\" \"MAD2 Project\"","label":"D"}]
  - AI explanation: The provided context contains the question and its official answer 'D', but the actual snippet of Python Jinja2 template code is missing from the retrieved context. However, based on the official answer provided in the context, option D is the correct command-line invocation corresponding to the template variables.
  - Stored official answer: "D"
- QQuestion 13 (record 13), page 8, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Which of the following is the correct flask_login code snippet to register a user as logged in for the current session?
  - Options: [{"text":"login_user(user.id)","label":"A"},{"text":"login_user(user)","label":"B"},{"text":"login_user(user.name)","label":"C"},{"text":"login_user(user.name and user.password)","label":"D"}]
  - AI explanation: In Flask-Login, the `login_user()` function is used to log in a user. It takes the user object itself (an instance of your User class) as its argument, rather than just an attribute like `user.id`, `user.name`, or credentials like `user.password`. Therefore, `login_user(user)` is the correct code snippet. Distractors A, C, and D pass specific attributes instead of the complete user object required by Flask-Login.
  - Stored official answer: "B"
- QQuestion 14 (record 14), page 9, MCQ, 3 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: true; explanation: NOT_GENERATED; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: Consider the following HTML code snippet (without any CSS styling). Which of the following statements correctly describes how the elements will be displayed by default in a browser?
  - Options: [{"text":"The content of all elements will appear on the same line as they are inline elements.","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]
  - Stored official answer: "C"
- QQuestion 19 (record 19), page 13, MSQ, 2 marks; answer source: AI_GENERATED; current answer source: AI_GENERATED; review: false; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Which of the following statements are true about DOM? Select all that apply.
  - Options: [{"text":"Changing the DOM value changes the HTML source file.","label":"A"},{"text":"JS can interact with DOM elements.","label":"B"},{"text":"DOM is created before the JS is executed.","label":"C"},{"text":"DOM is created after the JS is executed.","label":"D"},{"text":"HTML and DOM are identical.","label":"E"}]
  - AI explanation: The Document Object Model (DOM) is an in-memory representation of the web page created by the browser's rendering engine after parsing the HTML document, which happens before JavaScript scripts are typically executed to interact with or modify it. Therefore, statement C is true and statement D is false. JavaScript can indeed interact with and manipulate DOM elements (making statement B true). However, changing values in the DOM dynamically via JavaScript only affects the live view in the browser and does not modify the original HTML source file stored on the server, making statement A false. Finally, HTML and DOM are not identical (making statement E false), because HTML is the text source code, whereas the DOM is the structured, object-oriented, in-memory representation.
  - Stored AI-generated suggestion (not official): ["B","C"]
- QQuestion 21 (record 21), page 15, UNKNOWN, 4 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following HTML templates and Python Flask code.
  - Options: [{"text":"====== 1 passed, 1 deselected in 0.02s =========","label":"A"},{"text":"====== 1 passed, 2 deselected in 0.02s =========","label":"B"},{"text":"====== 1 failed, 1 deselected in 0.02s =========","label":"C"},{"text":"====== 1 failed, 2 deselected in 0.02s =========","label":"D"}]
  - AI explanation: The provided context mentions the question stem from the MAD-1 End-Term exam (page 15), but it does not supply the actual HTML templates, Python Flask code, or any image/diagram associated with Question 21. Without the code and templates, it is impossible to determine the test results or select the correct pytest output string. Therefore, no reliable solution can be computed.
- QQuestion 23 (record 23), page 16, MCQ, 5 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: PRESENT_IN_DATABASE; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Consider the following flask application "app.py" given below.
  - Options: [{"text":"Static folder verified: /assets","label":"A"},{"text":"Static folder verified: /public","label":"B"},{"text":"Invalid argument","label":"C"},{"text":"None of these","label":"D"}]
  - AI explanation: The provided course context mentions Flask application questions from various quizzes and exams, but does not include the specific code for 'app.py' or the complete options and text needed to determine the static folder configuration or error. Therefore, a reliable solution cannot be derived from the available context.
- QQuestion 24 (record 24), page 17, NAT, 2 marks; answer source: OFFICIAL; current answer source: OFFICIAL; review: false; explanation: NOT_GENERATED; source text match: yes; duplicate number/text: false/false; official answer page check: true.
  - Text: A magnetic disk can spin only in one direction with a constant speed of 5000rpm. What is the maximum delay(worst-case latency) before data transfer starts (in milliseconds)?
  - Options: []
  - Stored official answer: "12"
- QQuestion 25 (record 25), page 18, MSQ, 4 marks; answer source: UNVERIFIED; current answer source: UNVERIFIED; review: true; explanation: NOT_GENERATED; source text match: yes; duplicate number/text: false/false; official answer page check: not applicable.
  - Text: Select all that apply.
  - Options: [{"text":"","label":"A"},{"text":"","label":"B"},{"text":"","label":"C"},{"text":"","label":"D"}]
- Error: One or more stored questions need manual source review.

## API Test Results

- PASSED: Backend health ({"database":"connected","attempts":2})
- PASSED: PYQ document listing ({"returnedCount":3,"targetPapersListed":3})
- PASSED: Question listing ({"papers":[{"paper":"MAD-1 Quiz 1","count":11,"total":11},{"paper":"MAD-1 Quiz 2","count":12,"total":12},{"paper":"MAD-1 End-Term","count":21,"total":21}]})
- PASSED: Topic analysis ({"papers":[{"paper":"MAD-1 Quiz 1","topicCount":0},{"paper":"MAD-1 Quiz 2","topicCount":0},{"paper":"MAD-1 End-Term","topicCount":0}]})
- PASSED: Preparation recommendations ({"papers":[{"paper":"MAD-1 Quiz 1","questionCount":11,"recommendedTopics":0},{"paper":"MAD-1 Quiz 2","questionCount":12,"recommendedTopics":0},{"paper":"MAD-1 End-Term","questionCount":21,"recommendedTopics":0}]})
- PASSED: Practice question selection ({"selectedCount":5})
- FAILED: Practice answer submission and explanation: POST /pyq/practice failed: HTTP 500 (MALFORMED_MODEL_JSON). The attempt row was created before explanation generation failed.
- PASSED: Mock test creation ({"id":"cmxf4vp7r004rsuz48hh0yiby","questionCount":5})
- PASSED: Mock test submission ({"id":"cmxf4vp7r004rsuz48hh0yiby","status":"SUBMITTED","score":5}); only verifiably evaluated answers contribute to score.
- PASSED: Student analytics ({"sessionId":"mad1-pyq-e2e-2026-12-08T20-09-22-814Z","attempts":1,"mockTests":1})

## Errors

- Practice answer submission and explanation: Gemini returned malformed JSON; practice attempt is recorded, but the explanation response failed.

## Extraction Accuracy and Manual Review

- Question wording source checks compare normalized stored text with selectable text on the recorded PDF page.
- Official answers are included only when the stored provenance is OFFICIAL. AI_GENERATED/UNVERIFIED answers are never reported as official.
- Duplicate-number flags are informational because repeated numbering across sections may be legitimate. Duplicate-text flags indicate same normalized wording in the same paper.
- Review `needsReview`, failed page text checks, missing options/marks, missing explanations, and failed answer-page checks manually against the source PDF.

## Limitations

- Number markers were scanned in selectable PDF text as a heuristic only; no verified independent expected question count is available. The listed marker totals must not be interpreted as authoritative counts.
- The database stores answer provenance but not the exact answer-evidence quote. The script checks official answer values against selectable text on the recorded page where possible; manual review is still needed for a complete quote-level audit.
- PDF image/OCR extraction is not available. Sparse or image-only pages and needsReview flags require manual inspection.
