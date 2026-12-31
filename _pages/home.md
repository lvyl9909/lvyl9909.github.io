---
layout: profile
title: Home
permalink: /academic/
---
<section class="intro" aria-labelledby="name">
  <div class="bio">
    <h1 id="name">Yilin Lyu <span lang="zh">{{ site.author_other }}</span></h1>
    <p>I’m Alec, a joint PhD student in computer science at the <a href="https://www.siat.ac.cn/">Shenzhen Institutes of Advanced Technology, Chinese Academy of Sciences</a> and <a href="https://www.bnbu.edu.cn/en/">Beijing Normal-Hong Kong Baptist University</a>. My PhD advisors are <a href="https://baike.baidu.com/item/%E9%99%88%E9%92%9F/13839177" title="陈钟">Zhong Chen</a> and <a href="https://kangliu-geoai.github.io/kangliu/" title="刘康">Kang Liu</a>.</p>
    <p>I work on spatiotemporal data mining, urban computing and explainable AI. I study why people travel, how disasters disrupt daily routines and what drives the return to normal.</p>
    <div class="social">
      <a href="mailto:{{ site.email }}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/></svg>Email</a>
      <a href="https://scholar.google.com.au/citations?user={{ site.scholar_userid }}&amp;hl=zh-CN"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v6q6 5 12 0v-6m4-2v7"/></svg>Google Scholar</a>
      <a href="https://github.com/{{ site.github_username }}"><svg aria-hidden="true"><use href="#github"/></svg>GitHub</a>
      <a href="https://orcid.org/{{ site.orcid_id }}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5"/><path d="M7 10v7m0-10v.1M11 8v9h2a4.5 4.5 0 0 0 0-9Z"/></svg>ORCID</a>
      <a href="https://www.linkedin.com/in/{{ site.linkedin_username }}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M7 10v7m0-10v.1M11 10v7m0-4a3 3 0 0 1 6 0v4" stroke-width="2.4"/></svg>LinkedIn</a>
      <a href="/"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7zm0 20V12l9-5M3 7l9 5"/></svg>3D profile</a>
    </div>
  </div>
  <div class="portrait"><img src="/assets/img/yilin-lyu.webp" alt="Yilin Lyu" width="1122" height="1402" fetchpriority="high"></div>
</section>

<section class="block" aria-labelledby="selected">
  <div class="heading">
    <h2 id="selected">Selected research</h2>
    <a href="/publications/">All publications <svg aria-hidden="true"><use href="#arrow"/></svg></a>
  </div>
  <article class="work" id="remoe">
    <a class="figure" href="/assets/img/remoe-framework.png" aria-label="Enlarge the ReMoE framework">
      <img src="/assets/img/remoe-framework.png" alt="ReMoE combines recovery patterns from multiple experts and adjusts the forecast using predicted hazard conditions." width="4382" height="2456">
    </a>
    <div>
      <div class="topic">KDD <span>2027</span></div>
      <h3><a href="https://doi.org/10.1145/3862868.3871691">ReMoE: An Interpretable Mixture-of-Experts Framework for Human Mobility Recovery Forecasting Across Disasters</a></h3>
      <p>ReMoE combines recurring recovery patterns with local hazard forecasts to predict how quickly travel returns to normal. We tested it across 18 disasters.</p>
      <div class="links">
        <a href="https://doi.org/10.1145/3862868.3871691"><svg aria-hidden="true"><use href="#file"/></svg>Paper</a>
        <a href="https://github.com/lvyl9909/ReMoEKDD27"><svg aria-hidden="true"><use href="#code"/></svg>Code</a>
        <a href="/interest/#node=ReMoE">Graph <svg aria-hidden="true"><use href="#arrow"/></svg></a>
      </div>
    </div>
  </article>
  <article class="work" id="flair">
    <a class="figure" href="/assets/img/flair-framework.png" aria-label="Enlarge the FLAIR framework">
      <img src="/assets/img/flair-framework.png" alt="FLAIR uses trip timing, nearby places and travel history to identify activities in three stages." width="1900" height="1170">
    </a>
    <div>
      <div class="topic">Transportation Research Part C <span>2026</span></div>
      <h3><a href="https://doi.org/10.1016/j.trc.2026.105787">FLAIR: An LLM-integrated multi-layer framework for fine-grained activity type inference in human trajectory data</a></h3>
      <p>Why did someone stop here? FLAIR combines rules, machine learning and language models to distinguish 12 activities in travel records from Shenzhen.</p>
      <div class="links">
        <a href="https://doi.org/10.1016/j.trc.2026.105787"><svg aria-hidden="true"><use href="#file"/></svg>Paper</a>
        <a href="/interest/#node=FLAIR">Graph <svg aria-hidden="true"><use href="#arrow"/></svg></a>
      </div>
    </div>
  </article>
</section>

<section class="block">
  <div class="heading"><h2>Education</h2><a href="/industry/">Experience <svg aria-hidden="true"><use href="#arrow"/></svg></a></div>
  <div class="row"><span>2025 – Present</span><div><h3>PhD in Computer Science and Technology</h3><p>Shenzhen Institutes of Advanced Technology, CAS · Beijing Normal-Hong Kong Baptist University</p><p>Advisors · <a href="https://baike.baidu.com/item/%E9%99%88%E9%92%9F/13839177" title="陈钟">Zhong Chen</a> and <a href="https://kangliu-geoai.github.io/kangliu/" title="刘康">Kang Liu</a></p></div></div>
  <div class="row"><span>2023 – 2025</span><div><h3>MSc in Software Engineering</h3><p>University of Melbourne, Australia</p>
    <details><summary>Research and advisors</summary>
      <p>My <a href="/projects/srl.html">work on self-regulated learning</a> was supervised by <a href="https://findanexpert.unimelb.edu.au/profile/822941-abel-armas-cervantes/">Abel Armas Cervantes</a> and <a href="https://findanexpert.unimelb.edu.au/profile/6868-antonette-mendoza/">Antonette Mendoza</a>. I also worked on <a href="/projects/hierarchical.html">approximate conformance checking</a> with <a href="https://polyvyanyy.com/">Artem Polyvyanyy</a>. <a href="/assets/2025s1_final.pdf">Read the manuscript</a>.</p>
    </details>
  </div></div>
  <div class="row"><span>2017 – 2021</span><div><h3>BSc in Computer Science and Technology</h3><p>Zhengzhou University, China</p>
    <details><summary>Undergraduate thesis</summary>
      <p>My <a href="/assets/thesis_yilin_bachelor.pdf">thesis on virtual cell staining with U-GAT-IT</a>, supervised by Ruijie Zhu, received an Outstanding Graduate Thesis award. I ranked 15th out of 176 students in my class.</p>
    </details>
  </div></div>
</section>

<section class="block awards">
  <h2>Honors and awards</h2>
  <div class="row"><span>2024</span><div>Melbourne Global Scholars Award · University of Melbourne</div></div>
  <div class="row"><span>2021</span><div>First-Class Scholarship for Outstanding Students · Zhengzhou University</div></div>
  <div class="row"><span>2020</span><div>All-Rounder Outstanding Award · Zhengzhou University</div></div>
</section>
