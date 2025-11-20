import React, { useState, useEffect } from "react";
import axios from "axios";

const NewsSection = ({ city }) => {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNews = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`http://localhost:5000/news?city=${city}`);
        setNews(res.data.articles || []);
      } catch (err) {
        console.error("Failed to fetch news:", err.message);
        setNews([]);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, [city]);

  if (loading) return <p className="p-4">Loading news...</p>;
  if (!news.length) return <p className="p-4">No news available for {city}.</p>;

  return (
    <div className="p-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {news.map((article, idx) => (
        <div key={idx} className="border rounded-lg shadow p-4 flex flex-col">
          {article.urlToImage && (
            <img
              src={article.urlToImage}
              alt={article.title}
              className="w-full h-40 object-cover rounded mb-2"
            />
          )}
          <h3 className="font-semibold text-lg mb-1">{article.title}</h3>
          <p className="text-sm text-gray-600 mb-2">{article.source.name}</p>
          <p className="text-sm mb-2">{article.description}</p>
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto text-blue-600 hover:underline"
          >
            Read more
          </a>
        </div>
      ))}
    </div>
  );
};

export default NewsSection;
