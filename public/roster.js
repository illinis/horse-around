// The picker, bot roster and multiplayer protocol share these stable indices.
export const coats = [
  ['Biscuit', '#db793a','#ac4a27','#552b27','#ffa955'],
  ['Noodle', '#bca1f5','#8664bc','#43305e','#d9c5ff'],
  ['Butter', '#ffdd80','#d69847','#89452c','#fff2b8'],
  ['Pickle', '#73dcd1','#429991','#254654','#b4f3db'],
  ['Crumpet', '#f3879f','#bc4275','#63304a','#ffd4cf'],
  ['Socks', '#eeeae0','#a3a1b0','#46415d','#ffffff'],
  ['Beans', '#9b623d','#613026','#362231','#d59667'],
  ['Jelly', '#90b9ff','#4579bf','#303b79','#c4effb'],
  ['Muffin', '#ffb478','#bf7552','#c25130','#ffdaa5'],
  ['Tofu', '#abb0c8','#636987','#f4f3f1','#e4edf6'],
  ['Sprout', '#b1d672','#679754','#365340','#eff6a2'],
  ['Waffle', '#f2c886','#a2623a','#56352d','#fff5db'],
  ['Bubbles', '#ecabff','#ad6cc4','#652851','#ffe5ff'],
  ['Toast', '#91654a','#764431','#ffdb97','#dea15e'],
  ['Goose', '#fff4cf','#cfac82','#93573a','#ffffff'],
  ['Pepper', '#645466','#403349','#251d30','#9b8a9a']
].map(([name,base,shade,hair,light])=>({name,base,shade,hair,light}))

export function displayName(player) {
  const horse = coats[player.color].name
  const name = player.name?.trim()
  return player.autoName === true || player.bot || !name ? horse : `${name} (${horse})`
}

export function fillRoster(players,count) {
  const roster = players.slice()
  for (let color=0;color<coats.length && roster.length<count;color++) {
    if (players.some(p=>p.color===color)) continue
    roster.push({id:'bot'+color,name:coats[color].name,color,bot:true,ready:true})
  }
  return roster
}
