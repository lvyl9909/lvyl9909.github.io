---
layout: profile
title: Publications
permalink: /publications/
description: Papers, manuscripts and registered software by Yilin Lyu.
nav: true
nav_order: 4
---
<h1 class="page-title">Publications</h1>
<section class="block">
  <h2>Journal articles and manuscripts</h2>
  {% bibliography -f publications -q @article %}
</section>
<section class="block">
  <h2>Conference papers and submissions</h2>
  {% bibliography -f publications -q @inproceedings %}
</section>
<section class="block">
  <h2>Software copyrights</h2>
  {% bibliography -f publications -q @misc %}
</section>
