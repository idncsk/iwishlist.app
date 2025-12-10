export function FooterScenery() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-0 h-48 w-full overflow-hidden pointer-events-none select-none">
      {/* Hills */}
      <div className="absolute -bottom-10 -left-[10%] w-[120%] h-32 bg-white/40 backdrop-blur-[1px] rounded-[100%]"></div>
      <div className="absolute -bottom-16 -right-[10%] w-[120%] h-40 bg-white/50 backdrop-blur-[2px] rounded-[100%]"></div>

      {/* Trees - Hand-drawn style using CSS borders/transforms */}
      <div className="absolute bottom-12 left-[10%] opacity-20 transform -rotate-2">
        <div className="w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-b-[40px] border-b-emerald-900/40"></div>
        <div className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[30px] border-b-emerald-900/40 -mt-6 mx-auto"></div>
      </div>

      <div className="absolute bottom-16 right-[15%] opacity-20 transform rotate-3 scale-125">
        <div className="w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-b-[40px] border-b-emerald-900/40"></div>
        <div className="w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[30px] border-b-emerald-900/40 -mt-6 mx-auto"></div>
      </div>

       <div className="absolute bottom-20 left-[25%] opacity-10 transform scale-75">
        <div className="w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-b-[40px] border-b-emerald-900/40"></div>
      </div>

      {/* Snowman */}
      <div className="absolute bottom-10 right-[25%] opacity-30 transform -rotate-6">
        <div className="w-12 h-12 bg-slate-200 rounded-full mx-auto"></div>
        <div className="w-9 h-9 bg-slate-200 rounded-full mx-auto -mt-3"></div>
        <div className="w-6 h-6 bg-slate-200 rounded-full mx-auto -mt-2 relative">
             <div className="absolute top-2 left-1 w-1 h-1 bg-black rounded-full"></div>
             <div className="absolute top-2 right-1 w-1 h-1 bg-black rounded-full"></div>
        </div>
      </div>
    </div>
  )
}
