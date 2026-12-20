::: {.list .quarto-listing-default}

<% for (const item of items) { %>
```{=html}
<article class="quarto-post blog-post" <%- metadataAttrs(item).replaceAll("'", "") %> data-blog-categories="<%= utils.b64encode(JSON.stringify(item.categories || [])) %>" data-blog-keywords="<%= utils.b64encode(JSON.stringify(item['atlas-keywords'] || [])) %>" data-blog-hashtags="<%= utils.b64encode(JSON.stringify(item['atlas-hashtags'] || [])) %>">
  <% if (item.image) { %>
  <a class="blog-image" href="<%= item.path %>"><img loading="lazy" src="<%= item.image %>" alt="<%= item['image-alt'] || '' %>"></a>
  <% } %>
  <div class="blog-content">
    <div class="blog-meta">
      <% for (const category of item.categories || []) { %><a href="#category=<%= encodeURIComponent(category) %>" data-blog-filter="category" data-value="<%= category %>"><%= category %></a><% } %>
      <% if (item.date) { %><time class="listing-date"><% if (item['atlas-change-type'] === 'new' && item['atlas-creation-basis'] !== 'confirmed') { %><%= templateParams[item['atlas-creation-basis']] %> <% } %><%= item.date %></time><% } %>
      <% if (item['atlas-change-type']) { %><span class="blog-badge"><%= templateParams[item['atlas-change-type']] %></span><% } %>
    </div>
    <h3 class="listing-title"><a href="<%= item.path %>"><%= item.title %></a></h3>
    <div class="listing-description">
      <% if (item['atlas-summary']) { for (const line of item['atlas-summary']) { %><p><%= line %></p><% } } else if (item.description) { %><p><%= item.description %></p><% } %>
    </div>
    <% if (item['atlas-keywords']) { %><div class="blog-topics">
      <% for (const keyword of item['atlas-keywords']) { if (!(item.categories || []).some(category => category.toLocaleLowerCase() === keyword.toLocaleLowerCase())) { %><a href="#topic=<%= encodeURIComponent(keyword) %>" data-blog-filter="topic" data-value="<%= keyword %>"><%= keyword %></a><% } } %>
    </div><% } %>
    <% if (item['atlas-hashtags']) { %><div class="blog-hashtags">
      <% for (const tag of item['atlas-hashtags']) { if (!['datasciencelu', 'thedataatlas', 'dataanalytics', 'datascience'].includes(tag.toLowerCase())) { %><a href="#hashtag=<%= encodeURIComponent(tag) %>" data-blog-filter="hashtag" data-value="<%= tag %>">#<%= tag %></a><% } } %>
    </div><% } %>
  </div>
</article>
```
<% } %>

:::
