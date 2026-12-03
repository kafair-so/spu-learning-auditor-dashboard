(() => {
  let cascade;
  async function classifier(){
    cascade ||= fetch(chrome.runtime.getURL("vendor/facefinder.b64"))
      .then(response=>{if(!response.ok)throw Error("face_model_unavailable");return response.text();})
      .then(encoded=>{
        const bytes=Uint8Array.from(atob(encoded.trim()),value=>value.charCodeAt(0));
        return pico.unpack_cascade(new Int8Array(bytes.buffer));
      }).catch(error=>{cascade=null;throw error;});
    return cascade;
  }
  function detectPixels(image,classify){
    const hits=pico.cluster_detections(pico.run_cascade(image,classify,{
      shiftfactor:0.1,minsize:24,maxsize:Math.min(image.nrows,image.ncols),scalefactor:1.1
    }),0.2);
    return hits.filter(hit=>Number.isFinite(hit[3])&&hit[3]>10)
      .map(([row,column,size,confidence])=>({row,column,size,confidence}));
  }
  async function detect(image){
    try{
      const width=Number(image.naturalWidth||image.width),height=Number(image.naturalHeight||image.height);
      if(!width||!height)return {status:"unavailable",reason:"image_not_loaded",faces:[]};
      const ratio=Math.min(1,480/Math.max(width,height));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      const gray=new Uint8Array(canvas.width*canvas.height);
      for(let i=0;i<gray.length;i++)gray[i]=(2*pixels[i*4]+7*pixels[i*4+1]+pixels[i*4+2])/10;
      const classify=await classifier();
      const faces=detectPixels({pixels:gray,nrows:canvas.height,ncols:canvas.width,ldim:canvas.width},classify);
      return {status:"complete",source:"local_pico_face_presence",faces};
    }catch(error){
      return {status:"unavailable",reason:error?.name==="SecurityError"?"image_pixels_inaccessible":"face_model_unavailable",faces:[]};
    }
  }
  globalThis.SpuInstructorFace={detect,detectPixels};
})();
