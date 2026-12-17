'use strict';
// Browser regression function for an already-open local writer Playwright page.
// Deliberately never starts a browser, contacts a service or enters personal text.
module.exports=async function regression(page,cycles=6){
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 const message=page.getByRole('textbox',{name:'Message',exact:true});
 if(await message.inputValue())throw Error('Use a clean test page');
 await page.getByRole('combobox',{name:'Scan interval'}).selectOption({label:'0.75 s'});
 for(let i=0;i<cycles;i++){
  await message.fill('Offline scan check.');
  await click('Start switch scan');
  await click('Review message');
  await page.getByRole('dialog').getByText('Offline scan check.',{exact:true}).waitFor();
  await click('Show this message');
  await click('Write another');
  await click('Stop switch scan (F9)');
  await page.getByText('Switch scan off.',{exact:true}).waitFor({timeout:1500});
  if(await message.inputValue())throw Error('display did not clear');
 }
};
