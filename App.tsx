
import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import { 
  AdType, AdArchetype, PromptResult, 
  CampaignDetails, AvatarDetails, SavedConcept, Project 
} from './types';
import { engineerAdPrompt, generateSuggestion, generateImageFromPrompt } from './services/geminiService';

const App: React.FC = () => {
  const [projectName, setProjectName] = useState('New Project');
  const [campaign, setCampaign] = useState<CampaignDetails>({ offer: '', offerType: '', productType: '' });
  const [avatar, setAvatar] = useState<AvatarDetails>({ identity: '', painPoints: '', ageRange: '', sex: '' });
  const [concept, setConcept] = useState('');
  const [adType, setAdType] = useState<AdType>(AdType.STATIC_DISPLAY);
  const [archetype, setArchetype] = useState<AdArchetype>(AdArchetype.FREESTYLE);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isSuggestingAvatar, setIsSuggestingAvatar] = useState(false);
  const [isSuggestingConcept, setIsSuggestingConcept] = useState(false);
  
  const [result, setResult] = useState<PromptResult | null>(null);
  const [editablePrompt, setEditablePrompt] = useState<any>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [imageModel, setImageModel] = useState<'gemini-2.5-flash-image' | 'gemini-3-pro-image-preview'>('gemini-2.5-flash-image');
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [showAdvancedOffer, setShowAdvancedOffer] = useState(false);
  const [showAdvancedAvatar, setShowAdvancedAvatar] = useState(false);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('adcraft_projects');
    if (stored) {
      try { setProjects(JSON.parse(stored)); } catch (e) { console.error(e); }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!concept || !campaign.offer || !avatar.identity) return;
    setIsLoading(true);
    setGeneratedImageUrl(null);
    try {
      const data = await engineerAdPrompt(campaign, avatar, concept, adType, archetype);
      setResult(data);
      const cleanJson = data.engineeredPrompt.replace(/```json|```/g, '').trim();
      setEditablePrompt(JSON.parse(cleanJson));
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!editablePrompt) return;
    
    // Check for Pro Model key requirement
    if (imageModel === 'gemini-3-pro-image-preview') {
      const hasKey = await (window as any).aistudio?.hasSelectedApiKey();
      if (!hasKey) {
        await (window as any).aistudio?.openSelectKey();
        // Proceeding assuming success as per rules
      }
    }

    setIsGeneratingImage(true);
    try {
      const url = await generateImageFromPrompt(editablePrompt, imageModel);
      setGeneratedImageUrl(url);
    } catch (err) {
      alert("Image generation failed. Check your API limits.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const saveToProject = () => {
    if (!result || !editablePrompt) return;
    const newConcept: SavedConcept = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      concept, adType, archetype, result, editablePrompt, campaign, avatar
    };
    const projectIndex = projects.findIndex(p => p.name === projectName);
    let updatedProjects = [...projects];
    if (projectIndex > -1) {
      updatedProjects[projectIndex].concepts = [newConcept, ...updatedProjects[projectIndex].concepts];
    } else {
      updatedProjects = [{ id: crypto.randomUUID(), name: projectName, concepts: [newConcept] }, ...updatedProjects];
    }
    setProjects(updatedProjects);
    localStorage.setItem('adcraft_projects', JSON.stringify(updatedProjects));
    setExpandedProject(projectName);
    alert("Project state archived.");
  };

  const loadConcept = (projName: string, item: SavedConcept) => {
    setProjectName(projName);
    setCampaign(item.campaign);
    setAvatar(item.avatar);
    setConcept(item.concept);
    setAdType(item.adType);
    setArchetype(item.archetype);
    setResult(item.result);
    setEditablePrompt(item.editablePrompt);
    setGeneratedImageUrl(null);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Header />
      <main className="max-w-[1400px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 pb-24">
        
        {/* SIDEBAR */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="glass rounded-3xl p-6 h-fit sticky top-8 max-h-[85vh] overflow-y-auto custom-scrollbar">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-6 flex items-center justify-between">
              Archive
              <span className="bg-white/5 px-2 py-0.5 rounded text-blue-400 font-mono">{projects.length}</span>
            </h3>
            <div className="space-y-2">
              {projects.map((proj) => (
                <div key={proj.id} className="border border-white/5 rounded-2xl overflow-hidden bg-white/[0.01]">
                  <button onClick={() => setExpandedProject(expandedProject === proj.name ? null : proj.name)} className="w-full flex items-center justify-between p-4 hover:bg-white/[0.03]">
                    <span className="text-xs font-bold text-zinc-300">{proj.name}</span>
                    <span className="text-[10px] text-zinc-700 font-mono">{proj.concepts.length}</span>
                  </button>
                  {expandedProject === proj.name && (
                    <div className="p-2 space-y-1 animate-in">
                      {proj.concepts.map((c) => (
                        <div key={c.id} onClick={() => loadConcept(proj.name, c)} className="p-3 rounded-xl hover:bg-white/5 cursor-pointer text-[11px] text-zinc-400 truncate italic">
                          "{c.concept.substring(0, 30)}..."
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* BUILDER */}
        <section className="lg:col-span-5 space-y-6">
          <div className="glass rounded-[2.5rem] p-8 border-white/10 shadow-3xl">
            <form onSubmit={handleSubmit} className="space-y-8">
              <input value={projectName} onChange={(e) => setProjectName(e.target.value)} className="w-full bg-transparent text-2xl font-black text-white outline-none border-b border-white/5 pb-2" placeholder="Untitled Project" />
              
              <div className="space-y-4 p-6 bg-white/[0.02] rounded-3xl border border-white/5">
                <label className="text-[10px] font-black uppercase text-zinc-600">Core Offer</label>
                <input value={campaign.offer} onChange={(e) => setCampaign({...campaign, offer: e.target.value})} className="w-full bg-transparent border-b border-zinc-800 p-2 text-white outline-none" placeholder="The Hook" required />
                <button type="button" onClick={() => setShowAdvancedOffer(!showAdvancedOffer)} className="text-[9px] font-bold text-zinc-600 uppercase">Specs</button>
                {showAdvancedOffer && (
                  <div className="grid grid-cols-2 gap-4 pt-2 animate-in">
                    <input className="bg-black/40 text-xs p-3 rounded-xl border border-white/5" value={campaign.offerType} onChange={(e) => setCampaign({...campaign, offerType: e.target.value})} placeholder="Offer Type" />
                    <input className="bg-black/40 text-xs p-3 rounded-xl border border-white/5" value={campaign.productType} onChange={(e) => setCampaign({...campaign, productType: e.target.value})} placeholder="Product Type" />
                  </div>
                )}
              </div>

              <div className="space-y-4 p-6 bg-white/[0.02] rounded-3xl border border-white/5">
                <label className="text-[10px] font-black uppercase text-zinc-600">Target Avatar</label>
                <input value={avatar.identity} onChange={(e) => setAvatar({...avatar, identity: e.target.value})} className="w-full bg-transparent border-b border-zinc-800 p-2 text-white outline-none" placeholder="Target Persona" required />
                <button type="button" onClick={() => setShowAdvancedAvatar(!showAdvancedAvatar)} className="text-[9px] font-bold text-zinc-600 uppercase">Traits</button>
                {showAdvancedAvatar && (
                  <div className="space-y-4 pt-2 animate-in">
                    <input className="w-full bg-black/40 text-xs p-3 rounded-xl border border-white/5" value={avatar.painPoints} onChange={(e) => setAvatar({...avatar, painPoints: e.target.value})} placeholder="Pain Points" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-6">
                <select value={adType} onChange={(e) => setAdType(e.target.value as AdType)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none">
                  {Object.values(AdType).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={archetype} onChange={(e) => setArchetype(e.target.value as AdArchetype)} className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none">
                  {Object.values(AdArchetype).map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>

              <textarea value={concept} onChange={(e) => setConcept(e.target.value)} className="w-full h-32 bg-white/5 border border-white/10 rounded-[2rem] p-6 text-sm text-white outline-none" placeholder="Visual concept..." required />
              <button type="submit" disabled={isLoading} className="w-full py-5 rounded-[2rem] font-black text-xs tracking-widest uppercase bg-white text-black active:scale-95 transition-all">
                {isLoading ? 'Synthesizing...' : 'Engineer Master Prompt'}
              </button>
            </form>
          </div>
        </section>

        {/* OUTPUT & GENERATION */}
        <section className="lg:col-span-4 space-y-6">
          {editablePrompt ? (
            <div className="animate-in space-y-6">
              <div className="glass rounded-[2.5rem] p-8 border-white/10 space-y-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white uppercase tracking-widest">Creative Engine</h3>
                  <button onClick={saveToProject} className="p-2 bg-zinc-800 rounded-xl"><svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg></button>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase text-zinc-600">Image Generation Model</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => setImageModel('gemini-2.5-flash-image')}
                      className={`py-3 rounded-xl text-[10px] font-bold uppercase transition-all ${imageModel === 'gemini-2.5-flash-image' ? 'bg-blue-600 text-white' : 'bg-white/5 text-zinc-500 hover:bg-white/10'}`}
                    >
                      2.5 Flash (Fast)
                    </button>
                    <button 
                      onClick={() => setImageModel('gemini-3-pro-image-preview')}
                      className={`py-3 rounded-xl text-[10px] font-bold uppercase transition-all ${imageModel === 'gemini-3-pro-image-preview' ? 'bg-purple-600 text-white' : 'bg-white/5 text-zinc-500 hover:bg-white/10'}`}
                    >
                      3 Pro (2K/4K)
                    </button>
                  </div>
                  
                  {generatedImageUrl ? (
                    <div className="space-y-4 animate-in">
                      <div className="relative aspect-square rounded-[2rem] overflow-hidden border border-white/10 shadow-2xl">
                        <img src={generatedImageUrl} alt="Generated Creative" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                          <a href={generatedImageUrl} download="andromeda-creative.png" className="bg-white text-black px-4 py-2 rounded-full text-[10px] font-black uppercase">Download PNG</a>
                        </div>
                      </div>
                      <button onClick={handleGenerateImage} className="w-full py-4 text-[10px] font-black uppercase text-zinc-500 hover:text-white transition-colors">Regenerate</button>
                    </div>
                  ) : (
                    <button 
                      onClick={handleGenerateImage} 
                      disabled={isGeneratingImage}
                      className="w-full py-8 border-2 border-dashed border-white/10 rounded-[2rem] flex flex-col items-center justify-center gap-4 hover:border-blue-500/50 transition-all group"
                    >
                      {isGeneratingImage ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                      ) : (
                        <>
                          <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center group-hover:bg-blue-500/20 transition-all">
                            <svg className="w-6 h-6 text-zinc-600 group-hover:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600 group-hover:text-blue-400">Render Visual with Gemini</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="p-6 bg-black/60 rounded-3xl border border-white/5 space-y-4">
                  <h4 className="text-[9px] text-zinc-600 font-black uppercase">Engineered Prompt</h4>
                  <textarea
                    className="w-full bg-transparent text-xs text-zinc-400 outline-none resize-none leading-relaxed h-32 custom-scrollbar"
                    value={editablePrompt.visual_core?.subject || ''}
                    onChange={(e) => {
                      const p = {...editablePrompt};
                      if (!p.visual_core) p.visual_core = {};
                      p.visual_core.subject = e.target.value;
                      setEditablePrompt(p);
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[500px] glass rounded-[2.5rem] border-dashed border-2 border-white/5 flex flex-col items-center justify-center text-center p-12 opacity-30">
              <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Output pending synthesis</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default App;
