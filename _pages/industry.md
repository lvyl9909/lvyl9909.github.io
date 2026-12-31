---
layout: profile
title: Experience
permalink: /industry/
description: Research, engineering and industry experience of Yilin Lyu.
nav: true
nav_order: 3
---
<h1 class="page-title">Experience</h1>
<section class="block">
  <h2>Research</h2>
  <div class="row"><span>Dec 2024 – Apr 2025</span><div>
    <h3>Research Assistant · <a href="https://www.ttu.edu/">Texas Tech University</a></h3>
    <p>In <a href="https://www.depts.ttu.edu/stem/membership/member_bios/yuanlin_zhang.php/">Yuanlin Zhang’s group</a>, I explored how AI and logic can support K–12 education.</p>
  </div></div>
</section>
<section class="block">
  <h2>Industry</h2>
  {% assign roles = site.industry | sort: "importance" %}
  {% for role in roles %}
  <div class="row">
    <span>{{ role.period }}</span>
    <div>
      <h3>{{ role.title | split: '@' | first | strip }} · <a href="{{ role.company_link }}">{{ role.title | split: '@' | last | strip }}</a></h3>
      <p>{{ role.team }} · {{ role.category }}</p>
      <details><summary>Responsibilities</summary><p class="duties">{{ role.description }}</p></details>
    </div>
  </div>
  {% endfor %}
</section>
