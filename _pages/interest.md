---
layout: profile
title: Research graph
permalink: /interest/
description: Explore Yilin Lyu’s MSc and PhD research and interests in one interactive graph.
nav: true
nav_order: 5
---
<link rel="stylesheet" href="/assets/css/graph.css">
<div id="atlas" lang="zh-CN">
  <div class="atlas-top">
    <div class="atlas-id"><span class="live-dot"></span><span id="map-title">KNOWLEDGE GRAPH</span><span id="counts"></span></div>
    <div class="atlas-actions">
      <div class="stages" aria-label="研究阶段">
        <span>博士 · PhD</span><span>硕士 · MSc</span>
      </div>
      <div class="lookup">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" id="find-node" autocomplete="off" aria-label="搜索节点" placeholder="搜索节点" aria-controls="matches">
        <div id="matches" hidden></div>
      </div>
    </div>
  </div>
  <div class="atlas-viewport">
    <canvas id="network" tabindex="0" role="img" aria-label="自动旋转的三维知识图谱。拖动空白处旋转，拖动节点，滚轮缩放。也可以搜索或从目录中选择节点。"></canvas>
    <div id="hint" hidden></div>
    <aside id="node-info" aria-live="polite" hidden>
      <button class="dismiss" aria-label="关闭详情">×</button>
      <div class="label-id"></div>
      <h2></h2><p></p>
      <div class="neighbors"></div>
    </aside>
    <span class="orbit-guide">拖动空白处旋转 · 滚轮缩放</span>
    <div class="atlas-tools">
      <button id="play" title="暂停动画" aria-label="暂停动画"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button>
      <button id="plus" title="放大" aria-label="放大">+</button>
      <button id="minus" title="缩小" aria-label="缩小">−</button>
      <button id="fit" title="复位" aria-label="复位"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button>
    </div>
    <div class="atlas-scale" aria-hidden="true"></div>
  </div>
  <div class="atlas-bottom">
    <div id="themes" role="group" aria-label="按主题筛选"></div>
    <a class="studio-return" href="/studio/#research">3D profile <svg aria-hidden="true"><use href="#arrow"/></svg></a>
    <button id="browse" aria-expanded="false" aria-controls="directory"><svg viewBox="0 0 24 24"><path d="M3 5h2m3 0h13M3 12h2m3 0h13M3 19h2m3 0h13"/></svg>目录</button>
  </div>
  <div id="directory" hidden></div>
  <noscript>请启用 JavaScript 以查看交互式研究图谱。</noscript>
</div>
<script id="past-interests" type="application/json">{{ site.data.interests | jsonify }}</script>
<script src="/assets/js/d3.min.js" defer></script>
<script src="/assets/js/mobility-data.js" defer></script>
<script src="/assets/js/graph.js" defer></script>
