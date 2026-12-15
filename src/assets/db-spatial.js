/* Diagrams of addresses, hierarchical choices, geometry and machine state.
   Each example reads the same snapshots as its step and source expression. */
(() => {
  'use strict';

  function rules({text, rect, line, arrow}, {rows}, step) {
    const rule = rows[0][2][0];
    const count = rows[1][2].length;
    const result = rows[4][1][0];
    const matched = step >= 6;
    const x = 172;
    text(10, 22, '192.0.2.178', 'bold mono', 19, 'start');
    text(x, 22, '末段 178', 'muted', 16, 'start');
    text(503, 22, '高 24 位相同', 'muted', 16, 'end');
    const bits = (data, y, comparison) => {
      data.forEach((v, i) => {
        const same = v === rows[1][1][i];
        const style = i >= count ? 'quiet' : same ? 'active' : 'warm';
        rect(x + i * 42, y, 37, 37, style, 4);
        text(x + i * 42 + 18.5, y + 19, v, (i >= count ? 'muted' : 'ink') + ' mono bold', 20);
        if (comparison && i < count) text(x+i*42+18, y-17, same ? '=' : '≠', style + ' bold', 20);
      });
    };
    bits(rows[1][1], 48, false);
    text(10, 67, '查询地址', 'bold', 17, 'start');
    bits(rows[2][1], 118, true);
    text(10, 137, rule == null ? '待匹配' : ['.17 /32', '.128 /26'][rule], 'mono bold', 18, 'start');
    if (count && count < 8) line(x+81,40,x+81,164,'active dash');
    line(7,179,512,179,'muted');
    ['拒绝 .17', '允许 .128/26', '拒绝 .178'].forEach((label,i) => {
      const left = 8 + 173*i;
      const style = i === rule ? (i === 0 && step===3 ? 'warm' : 'active') : i < rule ? 'quiet' : 'ghost';
      rect(left,201,149,44,style,6);
      text(left+74,223,label,i===rule?'bold':'muted',17);
      if(i<2) arrow(left+151,223,left+170,223,i<rule?'active':'muted');
    });
    text(10,102,matched && result==='True'?'允许访问':result,'bold '+(matched?'active':step===3?'warm':'muted'),16,'start');
  }

  function files({rect, text, line, circle, path}, frame, step) {
    const points = [[154,38],[78,114],[230,114],[39,202],[116,202],[191,202],[268,202]];
    const labels = ['根','A','B','a','b','c','d'];
    const amounts = [12,7,9,6,5,8,3];
    if (step >= 2) rect(4,80,148,176,'soft',12);
    const selected = step >= 4 ? [1,6] : step >= 2 ? [1] : [];
    for (const [a,b] of frame.graph.edges) {
      line(...points[a],...points[b],selected.includes(b)?'active thick':'edge');
    }
    points.forEach(([x,y],i) => {
      const focus = frame.graph.active.includes(i);
      const tone = selected.includes(i) ? 'active' : focus ? 'cool' : i===5 ? 'ghost' : 'plain';
      if(i < 3) {
        rect(x-23,y-18,46,36,tone,5);
        path(`M${x-20} ${y-18} v-5 h18 l5 5`,focus?'cool':'muted');
      } else circle(x,y,19,tone);
      text(x,y,labels[i], 'bold', 19);
      text(x,y+35,i===5?'已加密':amounts[i],i===5?'muted':'bold mono',16);
    });
    line(313,15,313,245,'muted dash');
    text(332,26,'整包与分开处理','bold',18,'start');
    const priceRows = [['A',7,11,1],['B',9,3,3],['根',12,10,5]];
    priceRows.forEach(([label,whole,parts,ready],i)=>{
      const y=63+53*i;
      const decided=step>ready;
      text(331,y,label,'bold',17,'start');
      rect(362,y-17,55,34,decided&&whole<parts?'active':'plain');
      text(389,y,whole,'mono bold',18);
      text(430,y,step<ready?'·':whole<parts?'<':'>','muted',17);
      rect(445,y-17,59,34,decided&&whole>parts?'active':'plain');
      text(475,y,step<ready?'?':parts,'mono bold',18);
    });
    text(417,211,step>=6?'总费用  7 + 3 = 10':'自下向上汇总',step>=6?'bold active':'muted',17);
    text(417,240,step>=5?'已加密 1，待加密 3':'虚线圆为已加密','muted',16);
  }

  function block({rect, text, line, arrow, path}, frame, index) {
    const size=37, ox=39, oy=22;
    const distance=frame.rows[6][1][0];
    const trial=[1,3,5].includes(index);
    for (let i=0;i<5;i++) text(ox+(i+.5)*size,9,i,'muted mono',15);
    for(let r=0;r<6;r++) {
      text(20,oy+(r+.5)*size,r,'muted mono',15);
      for(let c=0;c<5;c++) {
        const x=ox+c*size,y=oy+r*size;
        const occupied = (r===3 && c===1) || (r===5 && c===2);
        rect(x,y,size,size,'soft',0);
        if(occupied){
          rect(x+1,y+1,size-2,size-2,'warm',2);
          for(let q=0;q<3;q++)line(x+6+q*7,y+19+q*6,x+19+q*6,y+6+q*7,'warm');
        }
      }
    }
    function outline(d,style) {
      path(`M${ox+size} ${oy+size*d} h111 v37 h-37 v37 h-37 v-37 h-37 Z`,style);
    }
    for(const [r,c] of [[0,1],[0,2],[0,3],[1,2]]) {
      rect(ox+c*size+2,oy+(distance+r)*size+2,size-4,size-4,'active',2).dataset.motion = 'piece-' + r + '-' + c;
    }
    if(trial) outline(distance+1,'cool dash thick');
    if(index===5) {
      const x=ox+size*1.5,y=oy+size*3.5;
      line(x-10,y-10,x+10,y+10,'warm thick');line(x-10,y+10,x+10,y-10,'warm thick');
    }
    arrow(246,oy+4,246,oy+(distance+1)*size,'active');
    text(281,48,'已下降','muted',17,'start');
    text(279,92,distance+' 行','active bold',35,'start');
    line(282,129,498,129);
    text(281,157,index===5?'左翼发生碰撞':index===6?'到达最低合法位置':trial?'试探下一行':'当前方块位置',index===5?'warm bold':'bold',19,'start');
    rect(283,185,19,19,'warm',3);
    text(314,195,'固定障碍','muted',16,'start');
    if(trial) {
      rect(283,219,19,19,'cool dash',3);
      text(314,229,'试探位置','cool',16,'start');
    } else {
      rect(283,219,19,19,'active',3);
      text(314,229,'正在下落的方块','active',16,'start');
    }
  }

  function areas({rect,text,path,line}, {rows}, index) {
    text(16,19,'原矩阵','bold',18,'start');
    text(292,19,'逐列累计高度','bold',18,'start');
    const x=29,y=58,s=46;
    rows.slice(0,3).forEach(([,row,active],r)=>{
      text(12,y+(r+.5)*s,r,'muted mono',15);
      row.forEach((v,c)=>{
        if (!r) text(x+(c+.5)*s,y-15,c,'muted mono',15);
        const tone = active.includes(c) ? (v==='0'?'warm':'active') : v==='1'?'plain':'quiet';
        rect(x+s*c,y+s*r,s-2,s-2,tone,3);
        text(x+s*(c+.5),y+s*(r+.5),v,(v==='1'?'ink bold':'muted')+' mono',20);
      });
    });
    const heights=rows[4][1];
    const base=193;
    line(286,base,500,base);
    heights.forEach((h,j)=>{
      const included=rows[5][1].includes(j);
      const left=298+j*51;
      if(h)rect(left,base-h*44,39,h*44,included?'cool':'soft',3);
      text(left+19,base-h*44-12,h,'bold mono',18);
      text(left+19,base+15,j,'muted mono',15);
    });
    const [left,width,height] = ({2:[1,2,1],5:[1,2,2],8:[2,1,3],9:[1,2,3],11:[0,4,2],12:[0,4,2]})[index] || [];
    if(width)path(`M${293+left*51} 193 v-${height*44} h${width*51-3} v${height*44} Z`,'active thick');
    if(index===6)path('M25 53 h140 v145 H25 Z','warm dash');
    const area=rows[6][1];
    text(121,232,area[0].replace('方 ','最大正方形  '),'active bold',18);
    text(391,237,index>=7&&index<12?'栈底 → 栈顶  '+rows[5][1].join('  '):area[1].replace('矩 ','最大矩形  '),'cool bold',17);
  }

  function island({text,rect,line,arrow}, {rows},i) {
    const x=27,y=43,s=46;
    for(let r=0;r<4;r++) {
      text(12,y+s*(r+.5),r,'muted mono',15);
      rows[r][1].forEach((v,c)=>{
        const left=x+s*c, top=y+s*r;
        if(!r)text(left+22,y-16,c,'muted mono',15);
        const tone=v==='候'?'warm':v==='✓'?'active':v==='陆'?'plain':'quiet';
        rect(left,top,s-3,s-3,tone,5);
        if(v==='·')line(left+16,top+22,left+27,top+22,'muted');
        else text(left+22,top+21,v==='陆'?1:v,rows[r][2].includes(c)?'bold':'ink',19);
        if(rows[r][2].includes(c))line(left+10,top+36,left+33,top+36,'active thick');
      });
    }
    text(284,42,'队首','bold',17,'start');
    arrow(337,42,430,42,'muted');
    text(489,42,'队尾','muted',17,'end');
    const queue=rows[4][1];
    queue.forEach((p,j)=>{
      const left=282+j*75;
      rect(left,64,68,40,p==='空'?'ghost':'warm');
      text(left+34,84,p,'mono',16);
    });
    if(queue[0]==='空'&&i===0)text(372,84,'等待入队','muted',16,'start');
    text(283,143,'已计入面积','muted',16,'start');
    const [a,b]=rows[5][1].map(t=>t.split(' ')[1]);
    for(let j=0;j<5;j++)rect(285+j*39,165,32,24,j<Number(a)?'active':'ghost',4);
    text(285,219,'本岛 '+a,'active bold',19,'start');
    text(400,219,'最大 '+b,'bold',19,'start');
  }

  function addresses({text,rect,line,path}, {rows}, step) {
    const left=14, pitch=44, base=151;
    const blocks=[[0,2,'/31'],[2,8,'/29'],[10,1,'/32']];
    const taken=rows[5][1][0]==='空'?0:rows[5][1].length;
    const target=rows[0][2];
    text(13,20,'192.0.2.6  至  192.0.2.16','mono bold',18,'start');
    text(500,20,'连续 11 个地址','muted',16,'end');
    const first=rows[1][1].filter(v=>v==='✓').length;
    if(first<11) {
      const x=left+pitch*(first+.5);
      text(Math.min(460,Math.max(x,53)),64,'当前起点','bold active',16).dataset.motion = 'start-label';
      path(`M${x} 79 V109`,'active arrow').dataset.motion = 'start';
    }
    rows[0][1].forEach((n,i)=>{
      const tone=i<first?'soft':target.includes(i)?'active':'plain';
      rect(left+i*pitch,115,pitch-2,36,tone,3);
      text(left+pitch*(i+.5)-1,133,'.'+n,'mono bold',16);
    });
    blocks.forEach(([start,size,label],idx)=>{
      if(idx>=taken)return;
      const x=left+start*pitch, w=pitch*size-2;
      path(`M${x} ${base+6} v9 h${w} v-9`,'active thick');
      text(x+w/2,186,label,'active mono bold',18);
    });
    const status=step===10?'2 + 8 + 1 = 11，正好覆盖全部地址':
      '对齐上限 '+ rows[3][1][0]+'     剩余 '+rows[2][1][1]+'     本次取 '+rows[4][1][0];
    text(258,232,status,'bold',18);
  }

  function division({text,rect,line,arrow}, {rows},i) {
    const [a,b]=rows[1][1], [rem,old,flag]=rows[3][1];
    text(15,20,'可写内存','bold',18,'start');
    text(363,20,'本轮寄存器','bold',18,'start');
    ['%rest','%count'].forEach((key,j)=>{
      const y=52+j*73, changed=rows[1][2].includes(j);
      const source=changed&&[6,10,14].includes(i) ? 'warm' : changed?'active':'plain';
      rect(16,y,147,53,source);
      text(28,y+26,key,'mono',16,'start');
      text(138,y+26,rows[1][1][j],'mono bold',23);
      const val=j?old:rem;
      rect(350,y,151,53,val==='·'?'ghost':'cool');
      text(363,y+26,j?'%old':'%rem','mono',16,'start');
      text(473,y+26,val,'mono bold',23);
      if(val==='·')return;
      if(changed && i!==16) {
        arrow(339,y+33,174,y+33,'active');
        text(256,y+14,j?'加 1 写回':'减 4 写回','active bold',16);
      } else {
        arrow(174,y+33,339,y+33,'cool');
        text(256,y+14,'load','cool mono',16);
      }
    });
    line(15,196,502,196);
    if (i===17) {
      text(260,227,'printf 输出  '+rows[4][1][0],'bold active',23);
    } else if(flag==='·') {
      text(258,226,'被除数 12        除数 4','bold',18);
    } else {
      text(15,226,rem+' ≥ 4  →  '+flag,'mono bold',18,'start');
      text(498,226,i===5||i===9||i===13?'等待商加一':b+' × 4 + '+a+' = 12','active bold',18,'end');
    }
  }
  Object.assign(window.DBScenes, {
    cidr: rules, 'file-directory': files, 'falling-block': block,
    'largest-square-and-rectangle': areas, 'max-area-of-island': island,
    'ip-range-to-cidr': addresses, 'llvm-integer-division': division
  });
})();
