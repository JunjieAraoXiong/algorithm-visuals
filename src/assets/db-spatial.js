/* Diagrams of addresses, hierarchical choices, geometry and machine state.
   Each example reads the same snapshots as its step and source expression. */
(() => {
  'use strict';

  function rules({text, rect, line, arrow}, {rows}, step) {
    const rule = rows[0][2][0];
    const count = rows[1][2].length;
    const result = rows[4][1][0];
    // The prefix line only chooses which bits take part; =/≠ appear once the
    // comparison line runs, so the verdict never shows before its code line.
    const verdict = result !== '待定';
    const x = 172;
    text(10, 22, '192.0.2.178', 'bold mono', 19, 'start');
    text(x, 22, '末段 178', 'muted', 16, 'start');
    text(503, 22, '高 24 位相同', 'muted', 16, 'end');
    const bits = (data, y, comparison) => {
      data.forEach((v, i) => {
        const same = v === rows[1][1][i];
        const style = i >= count ? 'quiet' : !verdict ? 'plain' : same ? 'active' : 'warm';
        rect(x + i * 42, y, 37, 37, style, 4);
        text(x + i * 42 + 18.5, y + 19, v, (i >= count ? 'muted' : 'ink') + ' mono bold', 20);
        if (comparison && verdict && i < count) text(x+i*42+18, y-17, same ? '=' : '≠', style + ' bold', 20);
      });
    };
    bits(rows[1][1], 48, false);
    text(10, 67, '查询地址', 'bold', 17, 'start');
    bits(rows[2][1], 118, true);
    text(10, 137, rule == null ? '待匹配' : ['.17 /32', '.128 /26'][rule], 'mono bold', 18, 'start');
    if (count && count < 8) {
      line(x+81,40,x+81,164,'muted dash');
      text(x + (count + 8) * 21 - 2, 101, '右移丢弃 ' + (8 - count) + ' 位', 'muted', 16);
    }
    const status = !verdict ? (count ? ['shift = ' + (8 - count), 'mono bold'] : null)
      : result === 'True' ? ['返回 True', 'active bold']
      : [result, (result === '匹配' ? 'active' : 'warm') + ' bold'];
    if (status) text(10, 102, status[0], status[1], 17, 'start');
    line(7,174,512,174,'muted');
    ['拒绝 .17', '允许 .128/26', '拒绝 .178'].forEach((label,i) => {
      const left = 8 + 173*i;
      const style = i === rule ? (result === '不匹配' ? 'warm' : 'active') : i < rule ? 'quiet' : 'ghost';
      rect(left,188,149,38,style,6);
      text(left+74,207,label,i===rule?'bold':'muted',17);
      if(i<2) arrow(left+151,207,left+170,207,i<rule?'active':'muted');
      const below = i < rule ? '已跳过' : i > rule && result === 'True' ? '不再检查' : '';
      if (below) text(left+74,244,below,'muted',16);
    });
  }

  function files({rect, text, line, circle, path}, frame, step) {
    const points = [[154,38],[78,114],[230,114],[39,202],[116,202],[191,202],[268,202]];
    const labels = ['根','A','B','a','b','c','d'];
    const amounts = [12,7,9,6,5,8,3];
    if (step >= 2) {
      rect(4,80,148,176,'soft',12);
      text(12,97,'整包','muted',16,'start');
    }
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
    // Column heads carry the two variables the code compares.
    text(389,14,'整包','muted',16);
    text(475,14,'分开','muted',16);
    text(389,35,'whole','muted mono',16);
    text(475,35,'separate','muted mono',16);
    // label, whole, separate, step the children's sum exists, step min() runs
    const priceRows = [['A',7,11,1,2],['B',9,3,3,4],['根',12,10,5,6]];
    priceRows.forEach(([label,whole,parts,ready,chosen],i)=>{
      const y=70+50*i;
      const decided=step>=chosen;
      text(331,y,label,'bold',17,'start');
      rect(362,y-17,55,34,decided&&whole<parts?'active':'plain');
      text(389,y,whole,'mono bold',18);
      text(431,y,decided?(whole<parts?'<':'>'):'·','muted',17);
      rect(445,y-17,59,34,decided&&whole>parts?'active':'plain');
      text(475,y,step<ready?'?':parts,'mono bold',18);
    });
    const k = frame.rows[1][2][0];
    if (k == null) text(417,214,'先递归到文件','muted',17);
    else {
      const [done, pending] = frame.rows[1][1][k].split(' / ');
      text(417,214,priceRows[k][0]+'：已加密 '+done+'，待加密 '+pending,'muted',16);
    }
    if (frame.line === 'result') text(417,244,'返回 (1, 3, 10)','active bold',18);
  }

  function block({rect, text, line, path}, frame, index) {
    const size=37, ox=39, oy=22;
    const distance=frame.rows[6][1][0];
    const trial=[1,3,5].includes(index);
    const middle = r => oy+(r+.5)*size;
    for (let i=0;i<5;i++) text(ox+(i+.5)*size,10,i,'muted mono',16);
    for(let r=0;r<6;r++) {
      text(20,middle(r),r,'muted mono',16);
      for(let c=0;c<5;c++) {
        const x=ox+c*size,y=oy+r*size;
        const occupied = (r===3 && c===1) || (r===5 && c===2);
        rect(x,y,size,size,'soft',0);
        if(occupied){
          // On the return step the obstacle that ended the fall stays marked.
          rect(x+1,y+1,size-2,size-2,'warm',2);
          for(let q=0;q<3;q++)line(x+6+q*7,y+19+q*6,x+19+q*6,y+6+q*7,'warm');
          if(index===6&&r===3) path(`M${x} ${y} h${size} v${size} h-${size} Z`,'warm thick');
        }
      }
    }
    function outline(d,style) {
      path(`M${ox+size} ${oy+size*d} h111 v37 h-37 v37 h-37 v-37 h-37 Z`,style);
    }
    if(distance>0) outline(0,'muted dash');
    for(const [r,c] of [[0,1],[0,2],[0,3],[1,2]]) {
      rect(ox+c*size+2,oy+(distance+r)*size+2,size-4,size-4,'active',2).dataset.motion = 'piece-' + r + '-' + c;
    }
    if(trial) outline(distance+1,'cool dash thick');
    if(index===5) {
      const x=ox+size*1.5,y=oy+size*3.5;
      line(x-10,y-10,x+10,y+10,'warm thick');line(x-10,y+10,x+10,y-10,'warm thick');
    }
    // Direct labels: a short leader from the shape's right edge to its name.
    const label = (r, from, name, style) => {
      line(from+4,middle(r),233,middle(r),'muted');
      text(239,middle(r),name,style,16,'start');
    };
    if(distance>0) label(0,ox+4*size,'起点','muted');
    label(distance,ox+4*size,'方块','active bold');
    if(trial) label(distance+1,ox+4*size,'试探','cool bold');
    label(5,ox+3*size,'障碍','warm');
    text(318,38,'已下降 distance','muted',16,'start');
    text(318,80,distance+' 行','active bold',34,'start');
    line(318,113,510,113,'muted');
    const details = {
      0: [['cells 只记 4 个实心格','ink'],['(0,1)  (0,2)','mono'],['(0,3)  (1,2)','mono']],
      2: [['整体下移一行','ink'],['distance 0 → 1','active bold mono']],
      4: [['整体下移一行','ink'],['distance 1 → 2','active bold mono']],
      5: [['试探再降一行','ink'],['board[3][1] = 1','warm bold mono'],['整步作废','warm']],
      6: [['返回 2','active bold'],['(3,1) 挡住左翼','warm']]
    }[index] || [['试探再降一行','ink'],['目标格都为空','cool bold']];
    details.forEach(([value, style], i) => text(318,141+31*i,value,style,17,'start'));
  }

  function areas({rect,text,path,line}, {rows}, index) {
    const x=46,y=54,s=42;
    const matrix=rows.slice(0,3).map(([,row])=>row);
    // Square side lengths for every row; prev is the row above the current one.
    const sides=[];
    matrix.forEach((row,r)=>{
      const side=[];
      row.forEach((v,c)=>side.push(v!=='1'?0:1+Math.min(
        r&&c?sides[r-1][c-1]:0, r?sides[r-1][c]:0, c?side[c-1]:0)));
      sides.push(side);
    });
    const current=index<3?0:index<6?1:2;
    const curr=rows[3][1];
    // The stack frames (rect, push, pop, end, finish) run after prev = curr.
    const saved=[2,5].includes(index)||index>=7;
    const prev=saved?curr:current?sides[current-1]:[0,0,0,0];
    const area=rows[6][1].map(t=>t.split(' ')[1]);
    text(8,14,'原矩阵','bold',18,'start');
    text(214,14,'最大正方形 '+area[0],'bold',17,'end');
    text(292,14,'逐列累计高度','bold',18,'start');
    text(508,14,'最大矩形 '+area[1],'bold',17,'end');
    rows.slice(0,3).forEach(([,row,active],r)=>{
      text(30,y+(r+.5)*s,r,'muted mono',16);
      row.forEach((v,c)=>{
        if (!r) text(x+(c+.5)*s,y-14,c,'muted mono',16);
        const tone = active.includes(c) ? (v==='0'?'warm':'active') : v==='1'?'plain':'quiet';
        rect(x+s*c,y+s*r,s-2,s-2,tone,3);
        text(x+s*(c+.5)-1,y+s*(r+.5)-1,v,(v==='1'?'ink bold':'muted')+' mono',20);
      });
    });
    if(index===6)path(`M${x-4} ${y-4} h${3*s+6} v${3*s+6} H${x-4} Z`,'warm dash');
    // curr[j + 1] = 1 + min(prev[j], prev[j + 1], curr[j]), drawn under column j.
    const j = {3:2,6:2}[index];
    const target = {1:[1,2],3:[2],4:[2],6:[2]}[index] || [];
    [['prev',prev,188],['curr',curr,218]].forEach(([name,values,top])=>{
      text(4,top+12.5,name,'muted mono',16,'start');
      values.forEach((v,c)=>{
        const neighbor = j!=null && (name==='prev' ? c===j-1||c===j : c===j-1);
        const tone = name==='curr'&&target.includes(c) ? 'active' : neighbor ? 'cool' : 'soft';
        rect(x+s*c,top,s-2,25,tone,3);
        text(x+s*(c+.5)-1,top+12.5,v,'mono '+(tone==='soft'?'muted':'bold'),17);
      });
    });
    const heights=rows[4][1];
    const base=198;
    line(286,base,500,base);
    heights.forEach((h,j)=>{
      const included=rows[5][1].includes(j);
      const left=298+j*51;
      if(h)rect(left,base-h*44,39,h*44,included?'cool':'soft',3);
      text(left+19,base-h*44-12,h,'bold mono',18);
      text(left+19,base+15,j,'muted mono',16);
    });
    const [left,width,height] = ({2:[1,2,1],5:[1,2,2],8:[2,1,3],9:[1,2,3],11:[0,4,2],12:[0,4,2]})[index] || [];
    if(width) {
      path(`M${293+left*51} ${base} v-${height*44} h${width*51-3} v${height*44} Z`,'active thick');
      text(292+left*51+width*51/2,base-height*22,height+' × '+width,'active bold',16);
    }
    const stack=rows[5][1][0]==='空'?[]:rows[5][1];
    if(stack.length||(index>=7&&index<12))text(391,242,'stack ['+stack.join(', ')+']','cool bold mono',17);
  }

  function island({text,rect,line,arrow}, {rows},i) {
    const x=27,y=43,s=46;
    // Which popped cell looks at which neighbour on the append/fresh lines.
    const look = {3:[[0,0],[0,1]],4:[[0,0],[1,0]],6:[[0,1],[1,1]],8:[[1,0],[1,1]],
      13:[[2,2],[2,3]],14:[[2,2],[3,2]],16:[[2,3],[2,4]],19:[[2,4],[3,4]]}[i];
    const skip = i===8;
    for(let r=0;r<4;r++) {
      text(12,y+s*(r+.5),r,'muted mono',16);
      rows[r][1].forEach((v,c)=>{
        const left=x+s*c, top=y+s*r;
        if(!r)text(left+22,y-16,c,'muted mono',16);
        const tone=v==='候'?'warm':v==='✓'?'active':v==='陆'?'plain':'quiet';
        rect(left,top,s-3,s-3,tone,5);
        if(v==='·') { if(!(skip&&r===2&&c<2)) text(left+21,top+21,0,'muted mono',18); }
        else text(left+22,top+21,v==='陆'?1:v,rows[r][2].includes(c)?'bold':'ink',19);
        if(rows[r][2].includes(c))line(left+10,top+36,left+33,top+36,'active thick');
      });
    }
    if(look) {
      const [[r1,c1],[r2,c2]]=look;
      const cx=c=>x+s*c+21.5, cy=r=>y+s*r+21.5;
      const dx=Math.sign(c2-c1), dy=Math.sign(r2-r1);
      // Run beside the cell glyphs (above a row step, right of a column step).
      const ox=dy*15, oy=-dx*14;
      arrow(cx(c1)+dx*6+ox,cy(r1)+dy*6+oy,cx(c2)-dx*8+ox,cy(r2)-dy*8+oy,skip?'muted dash':'cool');
      if(skip) text(cx(0)+23,cy(2),'已在 seen','muted bold',16);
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

  function addresses({text,rect,path}, frame) {
    const {rows, line: code} = frame;
    const left=14, pitch=44, top=108, base=top+36;
    const blocks=[[0,2,'/31'],[2,8,'/29'],[10,1,'/32']];
    const taken=rows[5][1][0]==='空'?0:rows[5][1].length;
    const target=rows[0][2];
    const [start, n]=rows[2][1];
    text(13,20,'192.0.2.6  至  192.0.2.16','mono bold',18,'start');
    text(507,20,'剩余 n = '+n,'bold',17,'end');
    const first=rows[1][1].filter(v=>v==='✓').length;
    if(first<11) {
      const x=left+pitch*(first+.5);
      const value=Number(start.slice(1));
      const [lx, anchor] = x < 150 ? [Math.max(8,x-22),'start'] : x > 370 ? [Math.min(512,x+22),'end'] : [x,'middle'];
      text(lx,50,'start '+start+' = 0b'+value.toString(2),'bold active mono',16,anchor).dataset.motion = 'start-label';
      path(`M${x} 64 V${top-6}`,'active arrow').dataset.motion = 'start';
    }
    rows[0][1].forEach((v,i)=>{
      const tone=i<first?'soft':target.includes(i)?'active':'plain';
      rect(left+i*pitch,top,pitch-2,36,tone,3);
      text(left+pitch*(i+.5)-1,top+18,'.'+v,'mono bold',16);
    });
    blocks.forEach(([from,size,label],idx)=>{
      if(idx>=taken)return;
      // Only the block the current append line records is highlighted.
      const fresh = code==='append' && idx===taken-1;
      const x=left+from*pitch, w=pitch*size-2;
      path(`M${x} ${base+6} v9 h${w} v-9`,fresh?'active thick':'thick');
      text(x+w/2,176,label,(fresh?'active':'ink')+' mono bold',18);
    });
    if(code==='finish') {
      text(260,218,'2 + 8 + 1 = 11，正好覆盖全部地址','bold active',18);
      return;
    }
    const known = {align:1, size:3, append:3}[code] || 0;
    const budget = 2 ** Math.floor(Math.log2(n));
    [['aligned', rows[3][1][0], 1, 'align'], ['budget', budget, 2, ''], ['size', rows[4][1][0], 3, 'size']]
      .forEach(([name,value,order,lineKey],i)=>{
        const lit = code===lineKey;
        rect(8+172*i,200,160,36,lit?'active':'plain',6);
        text(88+172*i,218,name+' = '+(known>=order?value:'·'),'mono '+(lit?'bold':'ink'),17);
      });
  }

  Object.assign(window.DBScenes, {
    cidr: rules, 'file-directory': files, 'falling-block': block,
    'largest-square-and-rectangle': areas, 'max-area-of-island': island,
    'ip-range-to-cidr': addresses
  });
})();
