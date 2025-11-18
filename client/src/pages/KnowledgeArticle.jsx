import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getKBArticleById } from "@/lib/api";

export default function KnowledgeArticle() {
  const { id } = useParams();
  const [article, setArticle] = useState(null);

  useEffect(() => {
    if (id) getKBArticleById(String(id)).then(setArticle);
  }, [id]);

  if (!article) return <div className="p-6">Loading...</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">{article.title}</h1>
        <p className="text-muted-foreground">{article.description}</p>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline">{article.category}</Badge>
        {(article.tags || []).map((t) => (
          <Badge key={t} variant="secondary" className="text-xs">{t}</Badge>
        ))}
      </div>
      <Card className="p-6 space-y-4">
        {(article.steps || []).map((s, i) => (
          <div key={i} className="flex gap-3">
            <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm">{i + 1}</div>
            <div className="text-sm text-foreground">{s}</div>
          </div>
        ))}
      </Card>
    </div>
  );
}