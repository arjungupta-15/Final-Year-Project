import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { createKBArticle } from "@/lib/api";
import { useNavigate } from "react-router-dom";

export default function KBManage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("other");
  const [tags, setTags] = useState("");
  const [steps, setSteps] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    const payload = {
      title,
      description,
      category,
      tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
      steps: steps.split("\n").map((s) => s.trim()).filter(Boolean),
      trending: false,
    };
    const created = await createKBArticle(payload);
    setSaving(false);
    if (created?.id) navigate(`/knowledge-base/${created.id}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Knowledge Base – Add Article</h1>
        <p className="text-muted-foreground">Create new help articles for employees.</p>
      </div>
      <Card className="p-6 space-y-4">
        <div className="space-y-2">
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Description</Label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Category</Label>
          <Input value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Tags (comma separated)</Label>
          <Input value={tags} onChange={(e) => setTags(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Steps (one per line)</Label>
          <Textarea value={steps} onChange={(e) => setSteps(e.target.value)} className="min-h-[160px]" />
        </div>
        <div className="flex gap-3">
          <Button onClick={handleSave} disabled={saving}>Save Article</Button>
          <Button variant="secondary" onClick={() => navigate('/knowledge-base')}>View Knowledge Base</Button>
        </div>
      </Card>
    </div>
  );
}