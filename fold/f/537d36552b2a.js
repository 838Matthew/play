// The journey: forty stages, eight in each world. Each is a row of beats in order; one beat is one thing to do.
// A an arch of stars that asks for a jump, B briars one after another, W a wide patch, T a tall briar (jump twice), G gaps,
// S stepping stones, M stones that ride up and down, F stones that fall, H a high road over thorns, U creatures,
// V a valley, C a canyon to glide, D a dash and a leap, L a lake, P lily pads, O a loop, K a bridge of cards, X a parcel.
// Q spikes that hang on threads: stay low. R a cart on a paper railway, N lanterns to bounce on, I a snowball down the hills. Y a parcel that stands on the road. Z a giant in a canyon: along its back, and up into the sky.
// A star after a beat hides a gold square there.
(function(root){
'use strict';
const L=[
 // Morning: one thing at a time
 ['First steps','A1 B1 U2 G* A3 B2 T* Ydragon* B1'],
 ['Twice as high','B1 T* G A1 T Z* B2 W T* G2 T',{tip:'Press again in the air to jump twice'}],
 ['The high road','H* B2 G H W H* T G2 H*',{tip:'Go high for the stars'}],
 ['Snail hop','U2 T U3* G W U3 H* S2 U4* T',{tip:'Land on a snail to bounce'}],
 ['Stepping stones','S2 B2 S3* T Z* S3 G2 S4* W'],
 ['The red parcel','B2 T G Xdragon W* S3 H* T V G2*',{tip:'Jump for the parcel'}],
 ['House of cards','B1 K* B2 K U2 H* G T K* W'],
 ['The great cut','B2 G W V S3* T U3 H* G2 K* B3 D G',{chase:1}],
 // Shore: water, leaves and stones that ride
 ['First swim','B1 L40* G T S2 L46* W T L44* G2',{tip:'In water, hold to rise'}],
 ['Stepping leaves','P38* B2 T Z* P46 W G2 P50* T'],
 ['Crab walk','U3* Q1 G B2 Q2* T U4 Q3 B1 U4*',{tip:'Stay low under hanging spikes'}],
 ['Low tide','V B2 Q1 V* S4 G L44* C Q2 W*',{tip:'Hold in the air to glide'}],
 ['Round and round','O B2 G Q2 O* S3 W Z* T Q2 H*'],
 ['Paper dart','B2 Q1 T G2 Xdart A1 T* S3 L40* D Q2 W*'],
 ['Rising stones','M2 Q1 M3* G2 Q2 M2 T W M3* H*'],
 ['The high tide','P42* Q2 L46 U3 G O K* D M3* T Q3 W G2',{chase:1}],
 // Harvest: slopes, creatures and stones that fall
 ['Paper railway','U4* Q2 R G2 V* T R* W',{tip:'A cart is waiting for you'}],
 ['Down the hills','V Q2 D V* W Z* G2 T Q1 V D W*'],
 ['Heavy paper','Q2 Xelephant U4* S3 B3 H* G2 Q3 T*',{tip:'Jump high and come down hard'}],
 ['Falling leaves','F3 Q1 F4* U2 T F3 C* Q2 W F5*',{tip:'Some stones fall. Keep moving'}],
 ['Double loop','O Q2 O* B3 U3 Z* W O G2 Q2 D* T'],
 ['Card tricks','K* Q2 K U3 T K* G2 F3 Q1 K*'],
 ['Harvest run','D B3 V* R Q2 S4* O U4 T H* Q1 G2'],
 ['The last load','B3 U4* G Q3 F4* R B3 O D L42* T Q1 G2 F3',{chase:1}],
 // Lantern night: faster, and closer together
 ['Paper lanterns','U3* G2 N6 S3* Q2 T G N8* W',{tip:'Land on a lantern to light it'}],
 ['Rooftops','S4* T Q1 S5 B3 Z* W Q2 S4*'],
 ['Night swim','L48* Q2 B2 L50* U3 T Q1 L46* G2'],
 ['Second dragon','B3 Q1 G Xdragon U3 T C* Q3 M4* G2 S4*'],
 ['Lantern loops','O Q2 N7* O G2* F3 Z* B3 Q2 W H'],
 ['Sleepwalk','K* U4* Q2 C T K B3 M3* Q1 K'],
 ['Moonlit dash','D Q1 D* B3 V T N8* S4 O Q3 D* W G2'],
 ['Midnight','U5* K Q2 W N7 C* O P46 F4* T M3 Q3 G2 N9',{chase:1}],
 // First snow: everything
 ['Snowball','U5* Q2 I G2 T Q1 I* F4* W',{tip:'Run into the snow'}],
 ['Thin ice','P48* F4 Q2 T Z* F5 W Q1 P50* G3'],
 ['Avalanche','V D I* F5 T Q2 V G3 D* W I F4*'],
 ['White dart','Q3 T Xdart M4* G3 K* C Q2 B3 S5*'],
 ['The long bridge','K* Q3 K T Z* W Q1 K U5 K*'],
 ['Cold wind','C* G2 Q1 M3 C* F3 T C* Q3 W'],
 ['Everything','U5 O Q3 K* L46 G3 N6 T P46* B4 R Xelephant B4 M4* W'],
 ['The thousandth fold','B4 T U6* Q3 G3 N7 C* F5 D P48 I M4 H* S5 Q2 G3 T',{chase:1}]];
const PER=8,NAMES=['Morning','Shore','Harvest','Lantern night','First snow'];
// how fast the scissors come, and the seconds to beat for the clock star: both measured with practice runs of every stage
const SCI=[0,0,0,0,0,0,0,8.3,0,0,0,0,0,0,0,10.3,0,0,0,0,0,0,0,9.1,0,0,0,0,0,0,0,10.2,0,0,0,0,0,0,0,11.5],
 PAR=[32,38,35,38,38,44,38,45,46,41,34,45,47,40,41,55,46,46,49,47,47,41,58,67,42,43,37,53,52,44,54,67,43,49,64,46,43,43,82,90];
const make=(s,i)=>{const w=i/PER|0,k=i%PER,o=s[2]||{},D=(w*.8+k/7*1.2)/4.4;
  return{i,w,k,name:s[0],plan:s[1].split(' ').map(t=>({k:t[0],coin:t.endsWith('*'),v:t.slice(1).replace('*','')})),D,v:10.5+5.5*D,chase:!!o.chase,tip:o.tip||'',seed:1000+i*37,sci:SCI[i],par:PAR[i],code:(w+1)+'-'+(k+1)}},LIST=L.map(make);
root.FoldStages={LIST,PER,NAMES};
})(typeof window!=='undefined'?window:globalThis);
