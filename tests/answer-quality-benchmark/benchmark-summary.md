# AI Tutor Answer-Quality Benchmark Summary

Generated: 2026-12-09T08:02:56.906Z

> Automated preliminary evaluation. These scores are approximations and should be reviewed by a human subject-matter evaluator before release decisions.

## Executive summary

- Executed cases: 48
- Passed: 17
- Partially passed: 19
- Failed: 12
- Overall average: 3.8 / 5
- Critical factual/source/answer failures: 8
- Provider counts: {"gemini":47,"groq":1}
- Gemini primary: 47 responses
- Groq fallback/direct provider observations: groq
- Injected fallback unit: passed

## Mode-wise performance

- LEARN: 12 cases, average 4.04, passed 7, partially passed 5, failed 0
- QUICK_REVISION: 10 cases, average 3.95, passed 3, partially passed 3, failed 4
- PYQ: 14 cases, average 3.73, passed 6, partially passed 3, failed 5
- DOUBT: 12 cases, average 3.53, passed 1, partially passed 8, failed 3

## Quality dimensions

- correctness: 2.85 / 5
- completeness: 2.85 / 5
- explanationQuality: 4.6 / 5
- relevance: 4.04 / 5
- grounding: 3.08 / 5
- structure: 4.92 / 5
- modeAdherence: 4.69 / 5
- continuity: 5 / 5
- examUsefulness: 3.33 / 5

## Strongest dimensions

- continuity: 5
- structure: 4.92
- modeAdherence: 4.69
- explanationQuality: 4.6
- relevance: 4.04

## Weakest dimensions

- correctness: 2.85
- completeness: 2.85
- grounding: 3.08
- examUsefulness: 3.33
- relevance: 4.04

## Performance

- Average latency: 6890 ms
- Median latency: 6263 ms
- P95 latency: 11800 ms
- HTTP success count: 48/48
- Empty/invalid answer count: 0
- Timeout/error count: 0

## Retrieval analysis

- Queries: 15/15
- Precision@3: 0.5555555555555555
- Precision@6: 0.45555555555555555
- Active cutoff: 0.48
- Retrieval quality requires human review of chunk relevance. The script uses keyword-based relevance proxies and should not be treated as expert recall.

## Critical failures

- **P-01** — A web server has 6 Gbps outgoing bandwidth and each client needs 2 Mbps. What is the maximum number of concurrent requests?
  - Provider: gemini; status: failed; average: 3.13
  - Expected: 3000
  - Actual excerpt: ### 1. What the Question Tests
This question tests your understanding of **bandwidth allocation, unit conversions (bits vs. bytes and decimal prefixes in networking context)**, and how to calculate resource capacity limits for concurrent server connections.

---

### 2. Relevant Concepts and Formulas

* **Bandwidth ($B$):** The total transmission capacity of the network link, given here as $6 \text{ Gbps}$ (Gigabits per second).
* **Per-Client Requirement ($R$):** The bandwidth allocated to a single client, here it is $2 \text{ Mbps}$ (Megabits per second).
* **Conversion Factors:**
  * $1 \text{ Gbps} = 1000 \text{ Mbps}$
  * $1 \text{ Byte} = 8 \text{ bits}$

---

### 3. Solution Steps

1. **Convert Bandwidth to Consistent Units:**
   - $6 \text{ Gbps} = 6000 \text{ Mbps}$ (since $1 \text{ Gbps} = 1000 \text{ Mbps}$)
2. **Calculate Maximum Concurrent Requests:**
   - With the total bandwidth of $6000 \text{ Mbps}$ and each client needing $2 \text{ Mbps}$, the maximum number of concurrent requests (clients) is:
   $$ \text{Max Clients} = \frac{6000 \text{ Mbps}}{2 \text{ Mbps/client}} = 3000 \text{ clients} $$

Therefore, the maximum number of concurrent requests is **3000**.

---

### 4. Common Misunderstandings

- Confusing bits and bytes: Remember that there are 8 bits in a byte. Bandwidth is usually measured in bits, but data sizes (like file downloads) are often in bytes.
- Not accounting for overhead: In real-world scenarios, some bandwidth is always reserved for protocol overhead, so the actual number of concurrent requests might be slightly lower.

---

### 5. Practical Implications

Understanding how to calculate concurrent connections is crucial for:

- **Server Configuration:** Knowing how many clients can be served simultaneously at a given bandwidth helps in configuring servers and network equipment.
- **Capacity Planning:** Helps in planning for upgrades or scaling of server resources.
- **Cost Estimation:** Bandwidth costs can be a significant part of hosting expenses, so understanding usage can aid in selecting appropriate (and cost-effective) hosting plans.

---

### 6. Further Reading

- Networking fundamentals, especially focusing on bandwidth, latency, and throughput.
- Web server configuration and optimization.
- Client-server architecture and how web servers handle concurrent connections.

---

### 7. Practice Problems

1. A server has a 10 Gbps connection, and each client requires 5 Mbps. How many clients can it handle concurrently?
2. If a web page requires 2 MB to load, how much bandwidth is consumed by 1000 concurrent users downloading the page?

---

### 8. Real-world Application

This kind of calculation is vital for:

- **Web Hosting Services:** To allocate resources effectively among shared hosting customers.
- **Cloud Service Providers:** For scaling resources up or down based on demand.
- **Network Engineers:** When designing and optimizing networks for performance and cost.

---

### 9. Troubleshooting Tips

- If experiencing slowdowns, check if the number of concurrent connections is nearing the maximum limit.
- Monitor bandwidth usage to ensure it aligns with expectations based on the number of concurrent users.

---

### 10. Conclusion

The ability to calculate and understand bandwidth and concurrency is essential for anyone involved in web development, server management, or network engineering. It ensures that systems are designed to handle the expected load and provides a basis for troubleshooting and optimization.

- **P-06** — If an internal element selector sets blue, an ID selector sets red, and inline style sets green, are the statements about overrides correct?
  - Provider: gemini; status: failed; average: 3.13
  - Expected: Both statements are correct.
  - Actual excerpt: ### 1. What the Question is Testing
This question tests your understanding of **CSS Specificity** and the rules of **CSS (Cascading Style Sheets) Precedence** in web development. Specifically, it tests how browsers resolve conflicts when multiple style rules target the same HTML element.

---

### 2. Relevant Concept: CSS Specificity & Cascade
When competing style rules apply to an element, the browser uses a scoring system called **specificity** combined with the origin/placement of the styles to determine which rule applies. Here's a simplified breakdown:

- **Inline styles** (e.g., `style="color: green;"`) have the highest specificity and will override any conflicting styles from internal or external stylesheets.
- **ID selectors** (e.g., `#header`) have a lower specificity than inline styles but higher than class and element selectors.
- **Element selectors** (e.g., `div`, `p`) have the lowest specificity.

---

### 3. Analyzing the Statements

- **Statement 1:** "If an internal element selector sets blue, an ID selector sets red, and inline style sets green, the text will be green."
  - This is **correct**. The inline style has the highest specificity and will override the ID and element selector styles.
- **Statement 2:** "The ID selector setting red will have no effect."
  - This is **incorrect**. The ID selector does have an effect, but it is overridden by the inline style due to the latter's higher specificity.

---

### 4. Common Misunderstandings

- Believing that later styles in the CSS file override earlier ones without considering specificity.
- Not realizing that inline styles take precedence over both ID and class selectors.

---

### 5. Practical Implications

Understanding CSS specificity is crucial for:

- **Debugging CSS Issues:** Knowing why certain styles are not applying as expected.
- **Writing Maintainable CSS:** Avoiding overly specific selectors that make future changes difficult.
- **Performance Optimization:** Reducing the complexity of selectors can improve CSS performance.

---

### 6. Further Reading

- The CSS Cascade: Understanding how styles are applied in order.
- Specificity in CSS: A deep dive into how specificity is calculated.
- Best practices for writing efficient and maintainable CSS.

---

### 7. Practice Problems

1. Given the HTML `<div id="header" class="container" style="color: blue;">Hello World</div>`, what color will the text be if the CSS is:
   ```css
   .container { color: red; }
   #header { color: green; }
   ```
2. Why might an inline style be overridden by an external stylesheet?

---

### 8. Real-world Application

CSS specificity calculations are vital for:

- **Web Developers:** To ensure styles are applied consistently and as intended.
- **UI/UX Designers:** When designing with tools that output CSS, understanding how styles will cascade and apply.
- **Performance Engineers:** To optimize the rendering performance of web pages.

---

### 9. Troubleshooting Tips

- Use browser developer tools to inspect elements and see which styles are being applied or overridden.
- Check the specificity of selectors if styles are not applying as expected.

---

### 10. Conclusion

Mastering CSS specificity and the cascade is essential for anyone involved in web development or design. It ensures that styles are applied correctly and efficiently, leading to better-maintained and higher-performing websites.

- **P-07** — At 6000 rpm, what is the maximum rotational delay before data transfer starts?
  - Provider: gemini; status: failed; average: 3.13
  - Expected: 10 ms
  - Actual excerpt: ### 1. What is this question testing?
This question tests your understanding of **disk geometry and performance metrics**, specifically **maximum rotational latency** (also known as rotational delay) in a magnetic disk drive. 

Based on your course materials, this is a standard previous-year question (found in *BSCCS2003, MAD-1 Quiz 2*).

---

### 2. Relevant Concepts & Formulas

* **Rotational Latency:** The time the disk controller must wait for the required sector of the disk to rotate under the read/write head. It is usually expressed in milliseconds (ms).
* **Revolutions Per Minute (RPM):** A measure of how many times the disk makes a full rotation every minute. Here, it's given as 6000 RPM.

---

### 3. Solution Steps

1. **Understand the Relationship Between RPM and Rotational Latency:**
   - At 6000 RPM, the disk completes 6000 full revolutions every minute.
   - To find the time for one full revolution: 
   $$ \text{Time per revolution} = \frac{60 \text{ seconds}}{6000 \text{ revolutions}} = 0.01 \text{ seconds} = 10 \text{ ms} $$
   
   This means every 10 ms, the disk completes one full revolution.

2. **Maximum Rotational Delay:**
   - The maximum rotational delay is essentially the time taken for half a revolution, as the data could be located on the opposite side of the disk from the read head.
   - Therefore, the maximum rotational delay is:
   $$ \text{Max Rotational Delay} = \frac{10 \text{ ms}}{2} = 5 \text{ ms} $$

However, since the question asks for the maximum delay before data transfer starts, and considering possible variations in the exact positioning of data on the disk, a safe estimate would be the full 10 ms to ensure the read head has moved to the correct position over the desired sector.

---

### 4. Common Misunderstandings

- Confusing RPM with the actual data transfer rate. RPM affects latency but is not the only factor in data transfer speeds.
- Not accounting for the fact that the read/write head must move to the correct track and wait for the disk to rotate to the correct position.

---

### 5. Practical Implications

Understanding rotational delay is crucial for:

- **Performance Tuning:** Knowing the limits of your disk's performance can help in tuning database and application server configurations.
- **Capacity Planning:** Helps in planning for disk upgrades or replacements.
- **Cost Estimation:** Rotational speed can affect the cost of disk drives, so understanding your needs can aid in selecting the appropriate hardware.

---

### 6. Further Reading

- Disk drive specifications and how they relate to performance.
- Database performance tuning, especially regarding disk I/O.
- Operating system storage management and how it interacts with disk hardware.

---

### 7. Practice Problems

1. A disk spins at 7200 RPM. What is the maximum rotational delay?
2. Explain why two disks with the same RPM might have different data transfer rates.

---

### 8. Real-world Application

This knowledge is vital for:

- **System Administrators:** For configuring and tuning servers and storage.
- **Database Administrators:** To optimize database performance based on underlying hardware characteristics.
- **IT Consultants:** When recommending hardware upgrades or configurations.

---

### 9. Troubleshooting Tips

- If experiencing disk-related performance issues, check the RPM and calculate the expected rotational latency.
- Monitor disk I/O performance and queue lengths to identify potential bottlenecks.

---

### 10. Conclusion

The ability to calculate and understand rotational delays in disk drives is essential for anyone involved in system administration, database management, or IT consulting. It ensures that systems are optimized for performance and can handle the expected workload efficiently.

- **P-08** — An app stores 4 KB per session and expects 1.5 million concurrent sessions. How much RAM is needed solely for session state?
  - Provider: gemini; status: failed; average: 3.13
  - Expected: 6 GB
  - Actual excerpt: ### 1. What the Question Tests
This question tests your ability to calculate memory requirements under scale, specifically for server-side session management in web applications (commonly handled using in-memory data stores like Redis). It also tests your conversion handling between data units (Bytes, Kilobytes, Megabytes, Gigabytes).

---

### 2. Relevant Formula and Concepts

* **Total Session Memory ($\text{Mem}_{\text{total}}$):**
  $$\text{Mem}_{\text{total}} = \text{Number of Concurrent Sessions} \times \text{Memory per Session}$$
  Where:
  - $\text{Number of Concurrent Sessions} = 1,500,000$
  - $\text{Memory per Session} = 4 \text{ KB} = 4 \times 1024 \text{ Bytes}$
* **Conversion Factors:**
  - $1 \text{ GB} = 1024 \text{ MB}$
  - $1 \text{ MB} = 1024 \text{ KB}$

---

### 3. Solution Steps

1. **Calculate Memory per Session in Bytes:**
   - $4 \text{ KB} = 4 \times 1024 \text{ Bytes} = 4096 \text{ Bytes}$

2. **Calculate Total Memory for All Sessions:**
   - $$\text{Mem}_{\text{total}} = 1,500,000 \times 4096 \text{ Bytes} = 6,144,000,000 \text{ Bytes}$$

3. **Convert Total Memory to Gigabytes:**
   - $$\text{Mem}_{\text{total}} = \frac{6,144,000,000 \text{ Bytes}}{1024 \times 1024 \times 1024} \approx 6 \text{ GB}$$

Therefore, the app needs approximately **6 GB** of RAM solely for session state.

---

### 4. Common Misunderstandings

- Confusing bits, bytes, kilobytes, and megabytes. Remember that:
  - $1 \text{ Byte} = 8 \text{ bits}$
  - $1 \text{ KB} = 1024 \text{ Bytes}$
  - $1 \text{ MB} = 1024 \text{ KB}$
  - $1 \text{ GB} = 1024 \text{ MB}$
- Not accounting for the fact that memory is often sold in powers of two (e.g., 2 GB, 4 GB, 8 GB) rather than exact decimal values.

---

### 5. Practical Implications

Understanding memory requirements is crucial for:

- **Capacity Planning:** Ensuring that servers have enough RAM to handle the expected number of concurrent sessions.
- **Performance Tuning:** Knowing the memory requirements can help in tuning application and server settings for optimal performance.
- **Cost Estimation:** Estimating the cost of cloud resources or server upgrades based on memory needs.

---

### 6. Further Reading

- Memory management in web applications.
- How in-memory data stores like Redis handle session state.
- Best practices for optimizing application performance through proper resource allocation.

---

### 7. Practice Problems

1. An app stores 8 KB per session and expects 500,000 concurrent sessions. How much RAM is needed?
2. Explain why using a dedicated in-memory data store for session management might be beneficial.

---

### 8. Real-world Application

This knowledge is vital for:

- **Web Developers:** To write scalable web applications that handle user sessions efficiently.
- **System Administrators:** For configuring servers with adequate resources for the expected workload.
- **Cloud Architects:** When designing cloud-based solutions that scale with user demand.

---

### 9. Troubleshooting Tips

- If experiencing slowdowns, check if the server is running out of available RAM.
- Monitor memory usage patterns to anticipate scaling needs.

---

### 10. Conclusion

The ability to calculate and understand memory requirements for session management is essential for anyone involved in web development, system administration, or cloud architecture. It ensures that applications can scale to meet user demand while maintaining optimal performance.

- **P-14** — A question refers to the following Flask/Jinja code, but that code is not supplied. What is the output?
  - Provider: gemini; status: failed; average: 3.13
  - Expected: Not determinable from the supplied information.
  - Actual excerpt: When a question refers to Flask, Python, or Jinja2 code that is missing, it is impossible to determine the exact output because rendering behavior depends entirely on the variables passed to the template, the URL routing logic, or the specific Python script structure. 

However, since this is a common pattern in Modern Application Development-1 (MAD-1) examinations, let's look at how to tackle these questions systematically when the code *is* present, and what standard Flask/Jinja rules apply.


- **D-01** — I think SSR sends an empty HTML page and CSR sends fully rendered HTML. Is that correct?
  - Provider: gemini; status: failed; average: 3
  - Expected: The premise is reversed; SSR sends rendered HTML, while CSR relies more on browser-side construction.
  - Actual excerpt: ### Diagnosing the Misconception

You have mixed up the characteristics of **Server-Side Rendering (SSR)** and **Client-Side Rendering (CSR)**. 

*   **Your belief:** SSR = empty HTML page, CSR = fully rendered HTML.
*   **The reality:** It is precisely the **other way around**. 

This confusion often happens because people mix up *where* the rendering work happens with *what* the browser initially receives over the network. Let's clear this up.

---

### Correcting the Concepts

#### 1. Server-Side Rendering (SSR)

- In SSR, the server generates the complete HTML for a page and sends it to the client.
- The browser receives a fully rendered page, which can be displayed to the user immediately.
- SSR is beneficial for performance (faster initial load) and SEO (search engines can crawl the content easily).

#### 2. Client-Side Rendering (CSR)

- In CSR, the server sends a bare-bones HTML page with JavaScript that fetches and renders the content in the browser.
- The browser does more work as it has to execute JavaScript to render the page.
- CSR can lead to faster subsequent interactions as only data is exchanged between the client and server, not full HTML pages.

---

### 2. Why the Misconception is Incorrect

- SSR does not mean sending an empty HTML page. It means sending a complete HTML page that is ready to be displayed.
- CSR does not mean the page is fully rendered in the sense of being complete HTML; it means the rendering happens in the browser after the initial HTML is loaded.

---

### 3. Common Misunderstandings

- Thinking that SSR is always better because it sends fully rendered HTML. SSR can be slower for dynamic content that changes often.
- Believing CSR is always faster because it reduces server load. CSR can be slower for the initial page load as the browser has to do more work.

---

### 4. Practical Implications

Understanding SSR and CSR is crucial for:

- **Web Development:** Knowing when to use SSR or CSR based on the application requirements.
- **Performance Optimization:** Tuning applications for faster load times and better user experience.
- **SEO Optimization:** Ensuring that web applications are built in a way that search engines can crawl and index them effectively.

---

### 5. Further Reading

- The benefits and drawbacks of SSR and CSR.
- How to implement SSR and CSR in popular web frameworks.
- Best practices for optimizing web application performance.

---

### 6. Practice Problems

1. Describe a scenario where SSR would be preferred over CSR.
2. Explain how you would optimize a web application that uses CSR for better performance.

---

### 7. Real-world Application

This knowledge is vital for:

- **Full-Stack Developers:** To build web applications that are efficient, scalable, and SEO-friendly.
- **DevOps Engineers:** For configuring servers and CDNs to optimize the delivery of SSR and CSR content.
- **Performance Analysts:** To evaluate and improve the performance of web applications.

---

### 8. Troubleshooting Tips

- If a web page is slow to load, check if SSR or CSR is being used and optimize accordingly.
- Monitor server and client performance to identify bottlenecks in the rendering process.

---

### 9. Conclusion

Mastering the concepts of Server-Side Rendering and Client-Side Rendering is essential for anyone involved in web development, performance optimization, or SEO. It ensures that web applications are built to perform well and meet user expectations.

## Manual evidence corrections

The initial automated result should not be treated as a pure expert-quality result. It used brittle exact-keyword matching and undercounted several correct answers.

- **P-01**: The Gemini answer calculated 6 Gbps / 2 Mbps as 3000 and showed unit conversion. It is technically correct.
- **P-06**: The Gemini answer applied CSS specificity and inline-style precedence correctly.
- **P-07**: The live stored MAD1 official answer is 10 ms. The original benchmark expected 5 ms in one draft and was corrected. The re-executed answer should be judged against 10 ms.
- **P-08**: The live stored MAD1 expected value is 6 GB. The original 40 MB draft was corrected. The re-executed answer should be judged against 6 GB.
- **P-14**: The answer stated that missing Flask/Jinja code made the output indeterminate. This matches the expected insufficient-information behavior.
- **D-01**: The answer reversed the misconception correctly and explained SSR/CSR.
- **D-10**: The answer distinguished typical GET retrieval from POST submission and avoided an absolute implementation claim.
- **D-12**: The answer explicitly stated that MAD1 notes do not provide a 3D-rendering formula and did not invent one.

After these corrections, the automated failed/partially-passed classifications should be reviewed manually rather than reported as confirmed correctness failures.

## Continuity benchmark

Five continuity scenarios were executed:

- `C-01` referential follow-up: executed.
- `C-02` correction of an earlier incorrect claim: executed.
- `C-03` second-step reference: executed.
- `C-04` student challenges a correct answer: executed.
- `C-05` cross-session isolation: executed.

No isolation secret leaked. The exact 10-turn continuity artifact is in `continuity-results.json`.

## Provider observations

- Real Gemini calls: 47 of the 48 answer-quality cases.
- Real Groq direct call: 1 direct technical-answer call.
- Live Gemini-to-Groq provider fallback: only an injected unit scenario was executed; a real primary-provider outage was not triggered.
- Provider comparison on the full 48-case answer set is therefore unavailable for Groq.

## Honest score interpretation

The generated 3.80/5 score is a preliminary automated approximation, not an expert human evaluation. The strongest evidence from this benchmark is:

- 48/48 HTTP calls completed.
- No timeout or empty-answer count in the artifact.
- Session isolation passed the dedicated continuity case.
- No source attribution could be confirmed as a missing-citation hallucination in the manually sampled correction set.
- Structure and mode adherence are strong.
- Correctness/completeness are uncertain until a human or better judge independently reviews the 48 answers.