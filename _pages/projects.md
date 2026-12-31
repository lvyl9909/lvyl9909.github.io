---
layout: profile
permalink: /projects/
title: Projects
description: Human mobility, process mining, AI in education and software projects.
nav: true
nav_order: 2
---
<h1 class="page-title">Projects</h1>
<section class="block">
  <h2>PhD research</h2>
  <article class="listing">
    <h3><a href="/academic/#remoe">ReMoE: An Interpretable Mixture-of-Experts Framework for Human Mobility Recovery Forecasting Across Disasters <svg aria-hidden="true"><use href="#external"/></svg></a></h3>
    <p>ReMoE combines recovery patterns from multiple experts and adjusts the forecast using predicted hazard conditions.</p>
  </article>
  <article class="listing">
    <h3><a href="/academic/#flair">FLAIR: An LLM-integrated multi-layer framework for fine-grained activity type inference in human trajectory data <svg aria-hidden="true"><use href="#external"/></svg></a></h3>
    <p>FLAIR uses trip timing, nearby places and travel history to identify activities in three stages.</p>
  </article>
</section>
{% assign categories = "research,development" | split: "," %}
{% assign projects = site.projects | sort: "importance" %}
{% for category in categories %}
<section class="block">
  <h2>{% if category == 'research' %}MSc research{% else %}Software development{% endif %}</h2>
  {% for project in projects %}
  {% if project.is_index and project.category == category %}
  <article class="listing">
    <h3><a href="{{ project.redirect | default: project.url }}">{{ project.title }} <svg aria-hidden="true"><use href="#external"/></svg></a></h3>
    <p>{{ project.description }}</p>
  </article>
  {% endif %}
  {% endfor %}
</section>
{% endfor %}
