"""src/ içindeki parçaları tek sayfada birleştirir: python3 build.py -> index.html (depoya girer, Pages derleme yapmaz)"""
import base64, json, os
B=os.path.dirname(os.path.abspath(__file__))+'/'
S=B+'src/'
head=open(S+'00_head.html',encoding='utf-8').read()
js=''.join(open(S+f,encoding='utf-8').read()+'\n' for f in sorted(os.listdir(S)) if f.endswith('.js'))
sm=B+'sample/'
SAMPLE={'proje.json':open(sm+'proje.json',encoding='utf-8').read(),'plan_normal.dxf':open(sm+'plan_normal.dxf',encoding='utf-8').read(),
 'program.xml':open(sm+'program.xml',encoding='utf-8').read(),'mahal.xlsx':base64.b64encode(open(sm+'mahal.xlsx','rb').read()).decode()}
pre='if(!window.THREE)throw document.body.insertAdjacentHTML("beforeend","<p style=\\"padding:20px\\">3B kütüphane yüklenemedi. Sayfayı yenileyin.</p>"),new Error("three yok");\n'
pre+='const SAMPLE='+json.dumps(SAMPLE,ensure_ascii=False).replace('</','<\\/')+';\n'
pre+='const BLENDER_PY='+json.dumps(open(''+B+'blender/render_4d.py',encoding='utf-8').read(),ensure_ascii=False).replace('</','<\\/')+';\n'
html=head+pre+js+'</script>\n</body>\n</html>\n'
open(B+'index.html','w',encoding='utf-8',newline='\n').write(html)
print('built',len(html)//1024,'KB')
