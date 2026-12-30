const Parser = require('rss-parser');
const parser = new Parser({timeout:10000,headers:{'User-Agent':'THE-WORLD-News/1.0'}});
const feeds = [
 {category:'World',url:'https://feeds.bbci.co.uk/news/world/rss.xml'},
 {category:'India',url:'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml'},
 {category:'Business',url:'https://feeds.bbci.co.uk/news/business/rss.xml'},
 {category:'Technology',url:'https://feeds.bbci.co.uk/news/technology/rss.xml'},
 {category:'Sports',url:'https://feeds.bbci.co.uk/sport/rss.xml'},
 {category:'Entertainment',url:'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml'}
];
module.exports = async (req,res)=>{
 res.setHeader('Cache-Control','s-maxage=300, stale-while-revalidate=600');
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 const results=await Promise.allSettled(feeds.map(async f=>{const feed=await parser.parseURL(f.url);return (feed.items||[]).slice(0,12).map(i=>({category:f.category,title:i.title||'Untitled',summary:(i.contentSnippet||i.summary||'').slice(0,420),url:i.link||'',source:feed.title||'BBC News',publishedAt:i.isoDate||i.pubDate||new Date().toISOString()}))}));
 const articles=results.flatMap(r=>r.status==='fulfilled'?r.value:[]).sort((a,b)=>new Date(b.publishedAt)-new Date(a.publishedAt));
 if(!articles.length)return res.status(502).json({error:'News feeds unavailable',articles:[]});
 return res.status(200).json({articles,updatedAt:new Date().toISOString()});
};
