::: {.list .quarto-listing-default}

<% for (const item of items) { %>
```{=html}
<article class="quarto-post blog-post" <%- metadataAttrs(item).replaceAll("'", "") %> data-blog-categories="<%= utils.b64encode(JSON.stringify(item.categories || [])) %>" data-blog-keywords="<%= utils.b64encode(JSON.stringify(item['atlas-keywords'] || [])) %>" data-blog-hashtags="<%= utils.b64encode(JSON.stringify(item['atlas-hashtags'] || [])) %>">
  <div class="blog-content">
    <div class="blog-meta">
      <% for (const category of item.categories || []) { %><a href="#category=<%= encodeURIComponent(category) %>" data-blog-filter="category" data-value="<%= category %>"><%= category %></a><% } %>
      <% if (item['atlas-date-label']) { %><span><%= item['atlas-date-label'] %></span><% } %>
      <% if (item.date) { %><time class="listing-date"><%= item.date %></time><% } %>
    </div>
    <h3 class="listing-title"><a href="<%= item.path %>"><%= item.title %></a></h3>
    <div class="listing-description">
      <% if (item.description) { %><p><%= item.description %></p><% } %>
    </div>
    <% if (item['atlas-hashtags'] && item['atlas-hashtags'].length) { %>
    <div class="blog-hashtags" aria-label="Hashtags">
      <% for (const hashtag of item['atlas-hashtags']) { %><a href="#hashtag=<%= encodeURIComponent(hashtag) %>" data-blog-filter="hashtag" data-value="<%= hashtag %>">#<%= hashtag %></a><% } %>
    </div>
    <% } %>
  </div>
  <% if (item['atlas-image']) { %>
  <a class="blog-image" href="<%= item.path %>"><img src="<%= item['atlas-image'] %>" alt="<%= item['atlas-image-alt'] || '' %>" loading="lazy" width="1000" height="1500"></a>
  <% } %>
</article>
```
<% } %>

:::
