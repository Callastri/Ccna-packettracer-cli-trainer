"use strict"

/* ============== DATA ============== */
const MODE_LABEL = {
  user:"User EXEC-modus (prompt eindigt op '>')",
  privileged:"Privileged EXEC-modus (prompt eindigt op '#')",
  global:"Global Configuration-modus ('(config)#')",
  interface:"Interface Configuration-modus ('(config-if)#')",
  line:"Line Configuration-modus ('(config-line)#')",
  vlan:"VLAN Configuration-modus ('(config-vlan)#')",
  pc:"het opdrachtvenster (command prompt) van het eindapparaat"
};

function promptFor(host, mode){
  switch(mode){
    case 'user': return host+'>';
    case 'privileged': return host+'#';
    case 'global': return host+'(config)#';
    case 'interface': return host+'(config-if)#';
    case 'line': return host+'(config-line)#';
    case 'vlan': return host+'(config-vlan)#';
    case 'pc': return host+'>';
    default: return host+'>';
  }
}

const ICONS = {
  pc: `<svg viewBox="0 0 48 48" fill="none"><rect x="8" y="8" width="32" height="22" rx="2" stroke="currentColor" stroke-width="2.5" color="#7891a3"/><line x1="18" y1="36" x2="30" y2="36" stroke="currentColor" stroke-width="2.5" color="#7891a3"/><line x1="24" y1="30" x2="24" y2="36" stroke="currentColor" stroke-width="2.5" color="#7891a3"/></svg>`,
  switch: `<svg viewBox="0 0 48 48" fill="none"><rect x="6" y="16" width="36" height="16" rx="2" stroke="currentColor" stroke-width="2.5" color="#7891a3"/><circle cx="13" cy="24" r="1.6" fill="currentColor" color="#5af78e"/><circle cx="19" cy="24" r="1.6" fill="currentColor" color="#5af78e"/><circle cx="25" cy="24" r="1.6" fill="currentColor" color="#5af78e"/><circle cx="31" cy="24" r="1.6" fill="currentColor" color="#5af78e"/><circle cx="37" cy="24" r="1.6" fill="currentColor" color="#5af78e"/></svg>`,
  router: `<svg viewBox="0 0 48 48" fill="none"><path d="M6 30 L24 14 L42 30" stroke="currentColor" stroke-width="2.5" color="#7891a3" fill="none"/><rect x="6" y="30" width="36" height="8" rx="2" stroke="currentColor" stroke-width="2.5" color="#7891a3"/></svg>`
};
function iconFor(dev){
  if(/^PC/i.test(dev)) return ICONS.pc;
  if(/^S\d/i.test(dev)) return ICONS.switch;
  return ICONS.router;
}

/* Each step: i=instruction, dev=active device label, m=required mode, c=accepted command variants,
   rm=resulting mode (default = m), host=new hostname after this step (optional), rgx=optional regex validator,
   out=array of simulated output lines shown after success, note=short conceptual callout */

const LABS = [
{
  code:"2.5.5", title:"Configure Initial Switch Settings", sub:"Basisconfiguratie van een switch (S1)",
  devices:["S1"], startHost:"Switch", startDev:"S1",
  steps:[
    {i:"Je opent de CLI van de switch voor het eerst. Je bevindt je in de <b>startmodus</b>. Welke modus is dit, en welk commando breng je naar de Privileged EXEC-modus?", m:'user', c:['enable','en']},
    {i:"Je wilt de configuratie kunnen wijzigen. Ga van je huidige modus naar de <b>Global Configuration</b>-modus.", m:'privileged', c:['configure terminal','conf t']},
    {i:"Geef de switch de hostname <b>S1</b>.", m:'global', c:['hostname s1'], host:'S1'},
    {i:"Stel het versleutelde privileged-wachtwoord in op <b>class</b>.", m:'global', c:['enable secret class']},
    {i:"Beveilig de console-poort. Ga naar de configuratie van <b>line console 0</b>.", m:'global', c:['line console 0'], rm:'line'},
    {i:"Stel het wachtwoord <b>cisco</b> in voor deze lijn.", m:'line', c:['password cisco']},
    {i:"Zorg dat er om dat wachtwoord gevraagd wordt bij het inloggen.", m:'line', c:['login']},
    {i:"Verlaat de line-configuratie en keer terug naar Global Configuration.", m:'line', c:['exit'], rm:'global'},
    {i:"Ga nu naar de configuratie van de <b>VTY-lijnen 0 t/m 15</b> (voor externe toegang).", m:'global', c:['line vty 0 15'], rm:'line'},
    {i:"Stel opnieuw het wachtwoord <b>cisco</b> in.", m:'line', c:['password cisco']},
    {i:"Zorg dat er om een wachtwoord gevraagd wordt bij inloggen via VTY.", m:'line', c:['login']},
    {i:"Sta zowel <b>SSH</b> als <b>Telnet</b> toe op deze lijnen.", m:'line', c:['transport input ssh telnet','transport input telnet ssh']},
    {i:"Verlaat de line-configuratie.", m:'line', c:['exit'], rm:'global'},
    {i:"Zorg dat alle wachtwoorden in de configuratie versleuteld worden opgeslagen.", m:'global', c:['service password-encryption']},
    {i:"Stel een banner-of-the-day in met als tekst <i>Unauthorized access prohibited!</i>, met <b>#</b> als scheidingsteken.", m:'global', rgx:/^banner motd #.+#$/, c:['banner motd # unauthorized access prohibited! #']},
    {i:"De switch heeft een beheeradres nodig. Ga naar de configuratie van <b>interface VLAN 1</b> (de SVI).", m:'global', c:['interface vlan 1'], rm:'interface'},
    {i:"Ken het IP-adres <b>192.168.1.10</b> met subnetmasker <b>255.255.255.0</b> toe.", m:'interface', c:['ip address 192.168.1.10 255.255.255.0']},
    {i:"Schakel deze interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Stel het standaard-gateway-adres <b>192.168.1.1</b> in voor de switch zelf.", m:'global', c:['ip default-gateway 192.168.1.1']},
    {i:"Keer in <b>één</b> commando terug naar de Privileged EXEC-modus.", m:'global', c:['end'], rm:'privileged'},
    {i:"Sla de actieve configuratie op als opstartconfiguratie.", m:'privileged', c:['copy running-config startup-config','copy run start','wr'],
      out:["Destination filename [startup-config]?","Building configuration...","[OK]"]}
  ]
},
{
  code:"10.3.4 / 10.4.3", title:"Connect a Router to a LAN", sub:"Router R1 aansluiten op twee LAN-segmenten",
  devices:["R1"], startHost:"Router", startDev:"R1",
  steps:[
    {i:"Open de CLI van de router. Ga naar de Privileged EXEC-modus.", m:'user', c:['enable','en']},
    {i:"Ga naar de Global Configuration-modus.", m:'privileged', c:['configure terminal','conf t']},
    {i:"Geef de router de hostname <b>R1</b>.", m:'global', c:['hostname r1'], host:'R1'},
    {i:"Stel het versleutelde privileged-wachtwoord in op <b>class</b>.", m:'global', c:['enable secret class']},
    {i:"Ga naar de configuratie van <b>line console 0</b>.", m:'global', c:['line console 0'], rm:'line'},
    {i:"Stel het wachtwoord <b>cisco</b> in.", m:'line', c:['password cisco']},
    {i:"Zorg dat er om dat wachtwoord gevraagd wordt.", m:'line', c:['login']},
    {i:"Verlaat de line-configuratie.", m:'line', c:['exit'], rm:'global'},
    {i:"Ga naar de configuratie van de <b>VTY-lijnen 0 t/m 15</b>.", m:'global', c:['line vty 0 15'], rm:'line'},
    {i:"Stel het wachtwoord <b>cisco</b> in.", m:'line', c:['password cisco']},
    {i:"Zorg dat er om dat wachtwoord gevraagd wordt.", m:'line', c:['login']},
    {i:"Verlaat de line-configuratie.", m:'line', c:['exit'], rm:'global'},
    {i:"Stel een banner-of-the-day in met als tekst <i>Authorized access only!</i>, met <b>#</b> als scheidingsteken.", m:'global', rgx:/^banner motd #.+#$/, c:['banner motd # authorized access only! #']},
    {i:"Ga naar de configuratie van interface <b>GigabitEthernet 0/0/0</b> (eerste LAN).", m:'global', c:['interface gigabitethernet0/0/0','interface gigabitethernet 0/0/0','int gi0/0/0'], rm:'interface'},
    {i:"Voeg een omschrijving toe: <i>Link to LAN</i>.", m:'interface', c:['description link to lan']},
    {i:"Ken het IP-adres <b>192.168.10.1</b> met masker <b>255.255.255.0</b> toe.", m:'interface', c:['ip address 192.168.10.1 255.255.255.0']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Ga nu naar interface <b>GigabitEthernet 0/0/1</b> (tweede LAN).", m:'global', c:['interface gigabitethernet0/0/1','interface gigabitethernet 0/0/1','int gi0/0/1'], rm:'interface'},
    {i:"Ken het IP-adres <b>192.168.11.1</b> met masker <b>255.255.255.0</b> toe.", m:'interface', c:['ip address 192.168.11.1 255.255.255.0']},
    {i:"Schakel deze interface ook in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Keer in één commando terug naar Privileged EXEC.", m:'global', c:['end'], rm:'privileged'},
    {i:"Controleer de status en IP-adressen van alle interfaces.", m:'privileged', c:['show ip interface brief','sh ip int br'],
      out:["Interface              IP-Address      OK? Method Status                Protocol",
           "GigabitEthernet0/0/0   192.168.10.1    YES manual up                    up",
           "GigabitEthernet0/0/1   192.168.11.1    YES manual up                    up"]},
    {i:"Bekijk de routeringstabel.", m:'privileged', c:['show ip route','sh ip ro'],
      out:["Gateway of last resort is not set","      192.168.10.0/24 is directly connected, GigabitEthernet0/0/0",
           "      192.168.11.0/24 is directly connected, GigabitEthernet0/0/1"]},
    {i:"Sla de configuratie op.", m:'privileged', c:['copy running-config startup-config','copy run start','wr'],
      out:["Destination filename [startup-config]?","Building configuration...","[OK]"]}
  ]
},
{
  code:"11.7.5", title:"Subnetting Scenario", sub:"Bereken en configureer een subnet voor 30 hosts",
  devices:["R1"], startHost:"R1", startDev:"R1",
  steps:[
    {i:"<b>Scenario:</b> netwerk 172.16.0.0/24. Een filiaal heeft een subnet nodig voor maximaal <b>30 hosts</b>. Je berekent dat een <b>/27</b>-prefix (255.255.255.224) volstaat, met 172.16.0.1 als gateway-adres. Ga naar de Privileged EXEC-modus.", m:'user', c:['enable','en']},
    {i:"Ga naar Global Configuration.", m:'privileged', c:['configure terminal','conf t']},
    {i:"Ga naar de configuratie van interface <b>GigabitEthernet 0/0/0</b>.", m:'global', c:['interface gigabitethernet0/0/0','interface gigabitethernet 0/0/0','int gi0/0/0'], rm:'interface'},
    {i:"Ken het berekende gateway-adres <b>172.16.0.1</b> toe met masker <b>255.255.255.224</b>.", m:'interface', c:['ip address 172.16.0.1 255.255.255.224']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Keer terug naar Privileged EXEC.", m:'global', c:['end'], rm:'privileged'},
    {i:"Controleer of de interface up/up staat en het juiste adres draagt.", m:'privileged', c:['show ip interface brief','sh ip int br'],
      out:["Interface              IP-Address      OK? Method Status                Protocol",
           "GigabitEthernet0/0/0   172.16.0.1      YES manual up                    up"]},
    {i:"Test de connectiviteit naar een host in dit subnet, bijvoorbeeld 172.16.0.2.", m:'privileged', c:['ping 172.16.0.2'],
      out:["Sending 5, 100-byte ICMP Echos to 172.16.0.2, timeout is 2 seconds:","!!!!!","Success rate is 100 percent (5/5)"]}
  ]
},
{
  code:"11.9.3", title:"VLSM Design and Implementation", sub:"Twee LAN's + een WAN-link met VLSM",
  devices:["R1"], startHost:"R1", startDev:"R1",
  steps:[
    {i:"<b>Scenario:</b> netwerk 192.168.5.0/24. LAN1 (Verkoop) heeft 60 hosts nodig, LAN2 (IT) 20 hosts, en er is een WAN-link naar een buurrouter. Je sorteert groot naar klein: LAN1 → /26 (192.168.5.0/26), LAN2 → /27 (192.168.5.64/27), WAN → /30 (192.168.5.96/30). Ga naar Privileged EXEC.", m:'user', c:['enable','en']},
    {i:"Ga naar Global Configuration.", m:'privileged', c:['configure terminal','conf t']},
    {i:"Ga naar interface <b>GigabitEthernet 0/0/0</b> voor LAN1 (grootste subnet eerst).", m:'global', c:['interface gigabitethernet0/0/0','interface gigabitethernet 0/0/0','int gi0/0/0'], rm:'interface'},
    {i:"Ken het gateway-adres <b>192.168.5.1</b> toe met masker <b>255.255.255.192</b> (/26).", m:'interface', c:['ip address 192.168.5.1 255.255.255.192']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Ga naar interface <b>GigabitEthernet 0/0/1</b> voor LAN2.", m:'global', c:['interface gigabitethernet0/0/1','interface gigabitethernet 0/0/1','int gi0/0/1'], rm:'interface'},
    {i:"Ken het gateway-adres <b>192.168.5.65</b> toe met masker <b>255.255.255.224</b> (/27).", m:'interface', c:['ip address 192.168.5.65 255.255.255.224']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Ga naar interface <b>Serial 0/0/0</b> voor de WAN-link (gebruik altijd /30 voor een link met maar 2 hosts).", m:'global', c:['interface serial0/0/0','interface serial 0/0/0','int s0/0/0'], rm:'interface'},
    {i:"Ken het adres <b>192.168.5.97</b> toe met masker <b>255.255.255.252</b> (/30).", m:'interface', c:['ip address 192.168.5.97 255.255.255.252']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Keer terug naar Privileged EXEC.", m:'global', c:['end'], rm:'privileged'},
    {i:"Bekijk de routeringstabel om de drie rechtstreeks verbonden netwerken te controleren.", m:'privileged', c:['show ip route','sh ip ro'],
      out:["      192.168.5.0/26 is directly connected, GigabitEthernet0/0/0",
           "      192.168.5.64/27 is directly connected, GigabitEthernet0/0/1",
           "      192.168.5.96/30 is directly connected, Serial0/0/0"]},
    {i:"Test de WAN-link met een ping naar de buurrouter op 192.168.5.98.", m:'privileged', c:['ping 192.168.5.98'],
      out:["Sending 5, 100-byte ICMP Echos to 192.168.5.98, timeout is 2 seconds:","!!!!!","Success rate is 100 percent (5/5)"]}
  ]
},
{
  code:"17.7.7", title:"Troubleshoot Connectivity Issues", sub:"PC1 kan de default gateway niet bereiken",
  devices:["PC1","S1"], startHost:"PC1", startDev:"PC1",
  steps:[
    {i:"<b>Scenario:</b> PC1 (192.168.1.15/24, gateway 192.168.1.1) klaagt dat het internet niet werkt. Controleer eerst op PC1 zelf de netwerkinstellingen.", m:'pc', dev:'PC1', c:['ipconfig'],
      out:["FastEthernet0 Connection: (default port)","   IP Address......................: 192.168.1.15",
           "   Subnet Mask......................: 255.255.255.0","   Default Gateway..................: 192.168.1.1"]},
    {i:"De instellingen van PC1 zelf lijken correct. Test nu de connectiviteit naar de default gateway.", m:'pc', dev:'PC1', c:['ping 192.168.1.1'],
      out:["Pinging 192.168.1.1 with 32 bytes of data:","Request timed out.","Request timed out.","Request timed out.",
           "Ping statistics: Packets: Sent = 4, Received = 0, Lost = 4 (100% loss)"]},
    {i:"De ping mislukt volledig — het probleem zit dus verderop. Ga naar S1 en naar de Privileged EXEC-modus.", m:'user', dev:'S1', c:['enable','en'], host:'S1'},
    {i:"Controleer de status van alle interfaces op S1, in het bijzonder VLAN 1 (de SVI).", m:'privileged', dev:'S1', c:['show ip interface brief','sh ip int br'],
      out:["Interface              IP-Address      OK? Method Status                    Protocol",
           "Vlan1                  192.168.1.5     YES manual administratively down    down","",
           "→ Probleem gevonden: de VLAN1-interface staat administratief uitgeschakeld."]},
    {i:"Ga naar Global Configuration om dit te corrigeren.", m:'privileged', dev:'S1', c:['configure terminal','conf t']},
    {i:"Ga naar interface <b>VLAN 1</b>.", m:'global', dev:'S1', c:['interface vlan 1'], rm:'interface'},
    {i:"Schakel de interface in.", m:'interface', dev:'S1', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie en keer daarna in één stap terug naar Privileged EXEC.", m:'interface', dev:'S1', c:['end'], rm:'privileged'},
    {i:"Sla de gecorrigeerde configuratie op.", m:'privileged', dev:'S1', c:['copy running-config startup-config','copy run start','wr'],
      out:["Destination filename [startup-config]?","Building configuration...","[OK]"]},
    {i:"Test vanaf PC1 opnieuw de connectiviteit naar de gateway om te bevestigen dat het probleem is opgelost.", m:'pc', dev:'PC1', c:['ping 192.168.1.1'],
      out:["Pinging 192.168.1.1 with 32 bytes of data:","Reply from 192.168.1.1: bytes=32 time=1ms TTL=255","Reply from 192.168.1.1: bytes=32 time=1ms TTL=255",
           "Ping statistics: Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)"]}
  ]
},
{
  code:"17.8.2", title:"Skills Integration Challenge", sub:"VLSM-adresschema + volledige configuratie van R1 en S1",
  devices:["R1","S1"], startHost:"Router", startDev:"R1",
  steps:[
    {i:"<b>Scenario:</b> netwerk 192.168.0.0/24 met vereisten: Staff 100 hosts, Sales 50 hosts, IT 25 hosts, Guest 25 hosts (later). VLSM groot→klein geeft: Staff → /25 (192.168.0.0/25), Sales → /26 (192.168.0.128/26), IT → /27 (192.168.0.192/27). Ga op R1 naar Privileged EXEC.", m:'user', c:['enable','en']},
    {i:"Ga naar Global Configuration.", m:'privileged', c:['configure terminal','conf t']},
    {i:"Geef de router de hostname <b>R1</b>.", m:'global', c:['hostname r1'], host:'R1'},
    {i:"Stel het privileged-wachtwoord in op <b>class</b>.", m:'global', c:['enable secret class']},
    {i:"Ga naar interface <b>GigabitEthernet 0/0/0</b> voor het Staff-netwerk (grootste subnet, /25).", m:'global', c:['interface gigabitethernet0/0/0','interface gigabitethernet 0/0/0','int gi0/0/0'], rm:'interface'},
    {i:"Ken het gateway-adres <b>192.168.0.1</b> toe met masker <b>255.255.255.128</b>.", m:'interface', c:['ip address 192.168.0.1 255.255.255.128']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Ga naar interface <b>GigabitEthernet 0/0/1</b> voor het Sales-netwerk (/26).", m:'global', c:['interface gigabitethernet0/0/1','interface gigabitethernet 0/0/1','int gi0/0/1'], rm:'interface'},
    {i:"Ken het gateway-adres <b>192.168.0.129</b> toe met masker <b>255.255.255.192</b>.", m:'interface', c:['ip address 192.168.0.129 255.255.255.192']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Ga naar interface <b>GigabitEthernet 0/0/2</b> voor het IT-netwerk (/27).", m:'global', c:['interface gigabitethernet0/0/2','interface gigabitethernet 0/0/2','int gi0/0/2'], rm:'interface'},
    {i:"Ken het gateway-adres <b>192.168.0.193</b> toe met masker <b>255.255.255.224</b>.", m:'interface', c:['ip address 192.168.0.193 255.255.255.224']},
    {i:"Schakel de interface in.", m:'interface', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', c:['exit'], rm:'global'},
    {i:"Keer terug naar Privileged EXEC en sla de configuratie van R1 op.", m:'global', c:['end'], rm:'privileged'},
    {i:"Sla de R1-configuratie op als opstartconfiguratie.", m:'privileged', c:['copy running-config startup-config','copy run start','wr'],
      out:["Destination filename [startup-config]?","Building configuration...","[OK]"]},
    {i:"Ga nu naar <b>S1</b> (switch in het Staff-netwerk) en naar Privileged EXEC.", m:'user', dev:'S1', c:['enable','en'], host:'S1'},
    {i:"Ga naar Global Configuration.", m:'privileged', dev:'S1', c:['configure terminal','conf t']},
    {i:"Geef de switch de hostname <b>S1</b>.", m:'global', dev:'S1', c:['hostname s1']},
    {i:"Stel het privileged-wachtwoord in op <b>class</b>.", m:'global', dev:'S1', c:['enable secret class']},
    {i:"Ga naar interface <b>VLAN 1</b> voor het beheeradres.", m:'global', dev:'S1', c:['interface vlan 1'], rm:'interface'},
    {i:"Ken een adres uit het Staff-bereik toe, bijvoorbeeld <b>192.168.0.2</b>, met masker <b>255.255.255.128</b>.", m:'interface', dev:'S1', c:['ip address 192.168.0.2 255.255.255.128']},
    {i:"Schakel de interface in.", m:'interface', dev:'S1', c:['no shutdown','no shut']},
    {i:"Verlaat de interfaceconfiguratie.", m:'interface', dev:'S1', c:['exit'], rm:'global'},
    {i:"Stel de default-gateway van S1 in op het R1-adres <b>192.168.0.1</b>.", m:'global', dev:'S1', c:['ip default-gateway 192.168.0.1']},
    {i:"Keer terug naar Privileged EXEC.", m:'global', dev:'S1', c:['end'], rm:'privileged'},
    {i:"Sla de S1-configuratie op.", m:'privileged', dev:'S1', c:['copy running-config startup-config','copy run start','wr'],
      out:["Destination filename [startup-config]?","Building configuration...","[OK]"]},
    {i:"Verifieer de end-to-end connectiviteit: ping van S1 naar R1 (192.168.0.1).", m:'privileged', dev:'S1', c:['ping 192.168.0.1'],
      out:["Sending 5, 100-byte ICMP Echos to 192.168.0.1, timeout is 2 seconds:","!!!!!","Success rate is 100 percent (5/5)"]}
  ]
}
];

/* ============== STATE ============== */
let state = { labIdx:0, stepIdx:0, host:"", dev:"", attempts:0, hinted:false, revealed:false,
  score:{correct:0, help:0, total:0}, log:[] };

/* ============== HELPERS ============== */
function norm(s){
  return (s||"").trim().toLowerCase()
    .replace(/\s+/g,' ')
    .replace(/\s*\/\s*/g,'/')
    .replace(/[.]+$/,'');
}
function classifyMode(raw){
  const s = norm(raw);
  if(/config-if|config-subif|interface\s*config|interface\s*mode/.test(s)) return 'interface';
  if(/config-line|line\s*config|line\s*mode/.test(s)) return 'line';
  if(/config-vlan|vlan\s*config|vlan\s*mode/.test(s)) return 'vlan';
  if(/config-/.test(s)) return 'other';
  if(/pc|desktop|command prompt|eindapparaat/.test(s)) return 'pc';
  if(/global|^config$|\(config\)/.test(s)) return 'global';
  if(/priv/.test(s)) return 'privileged';
  if(/user/.test(s)) return 'user';
  if(s.endsWith('#')) return 'privileged';
  if(s.endsWith('>')) return 'user';
  return 'unknown';
}
function curLab(){ return LABS[state.labIdx]; }
function curStep(){ return curLab().steps[state.stepIdx]; }

/* ============== RENDER ============== */
function renderSidebar(){
  const el = document.getElementById('labList');
  el.innerHTML = LABS.map((l,i)=>{
    const done = (i===state.labIdx)? state.stepIdx : (labProgress[i]||0);
    const pct = Math.round(100*done/l.steps.length);
    return `<div class="lab-btn ${i===state.labIdx?'active':''}" onclick="loadLab(${i})">
      <span class="code">${l.code}</span>
      <span class="name">${l.title}</span>
      <div class="prog"><i style="width:${pct}%"></i></div>
    </div>`;
  }).join('');
}
let labProgress = {};

function renderTopo(){
  const lab = curLab();
  const activeDev = curStep() ? (curStep().dev || lab.startDev) : lab.startDev;
  const el = document.getElementById('topo');
  el.innerHTML = lab.devices.map((d,i)=>{
    const link = i < lab.devices.length-1 ? '<div class="topo-link"></div>' : '';
    return `<div class="topo-node ${d===activeDev?'active':''}">${iconFor(d)}<span>${d}</span></div>${link}`;
  }).join('');
}

function pushLog(type, text){ state.log.push({type,text}); }

function renderTerminal(){
  const body = document.getElementById('termBody');
  body.innerHTML = state.log.map(l=>{
    if(l.type==='sys') return `<div class="l-sys">${l.text}</div>`;
    if(l.type==='cmd') return `<div class="l-cmd">${l.text}</div>`;
    if(l.type==='out') return `<div class="l-out">${l.text}</div>`;
    if(l.type==='note') return `<div class="l-note">${l.text}</div>`;
    return `<div>${l.text}</div>`;
  }).join('');
  document.getElementById('termTitle').textContent = `Packet Tracer — ${curLab().devices.join(' / ')} CLI`;
  body.scrollTop = body.scrollHeight;
}

function renderScore(){
  document.getElementById('scCorrect').textContent = state.score.correct;
  document.getElementById('scHelp').textContent = state.score.help;
  document.getElementById('scTotal').textContent = state.score.total;
}

function renderTask(){
  const lab = curLab();
  const card = document.getElementById('taskCard');
  if(state.stepIdx >= lab.steps.length){
    const total = lab.steps.length;
    card.innerHTML = `<div class="complete">
      <h2>Labo voltooid ✓</h2>
      <div class="stat">${state.score.correct}/${total}</div>
      <p>correct beantwoord zonder hulp — ${state.score.help} stap(pen) met hint of onthulling.</p>
      <div class="btn-row" style="justify-content:center;">
        <button class="primary" onclick="loadLab(${state.labIdx})">Opnieuw oefenen</button>
        ${state.labIdx < LABS.length-1 ? `<button onclick="loadLab(${state.labIdx+1})">Volgende labo →</button>` : ''}
      </div>
    </div>`;
    return;
  }
  const step = curStep();
  card.innerHTML = `
    <div class="task-head">
      <span class="step-count">Stap ${state.stepIdx+1} / ${lab.steps.length} — ${step.dev || lab.startDev}</span>
    </div>
    <div class="task-instr">${step.i}</div>
    <div class="field-row">
      <div class="field">
        <label>Modus</label>
        <input id="inMode" type="text" autocomplete="off" placeholder="bv. global config, interface config, privileged...">
      </div>
      <div class="field">
        <label>Commando</label>
        <input id="inCmd" type="text" autocomplete="off" placeholder="typ het IOS-commando">
      </div>
    </div>
    <div class="btn-row">
      <button class="primary" onclick="checkStep()">Controleer</button>
      <button class="ghost" onclick="giveHint()">Hint</button>
      <button class="ghost" id="revealBtn" style="display:none" onclick="revealAnswer()">Toon antwoord</button>
    </div>
    <div class="feedback" id="feedback"></div>
  `;
  const modeInput = document.getElementById('inMode');
  const cmdInput = document.getElementById('inCmd');
  cmdInput.addEventListener('keydown', e=>{ if(e.key==='Enter') checkStep(); });
  modeInput.addEventListener('keydown', e=>{ if(e.key==='Enter') cmdInput.focus(); });
  modeInput.focus();
}

/* ============== ACTIONS ============== */
function loadLab(idx){
  labProgress[state.labIdx] = state.stepIdx;
  state = { labIdx: idx, stepIdx:0, host: LABS[idx].startHost, dev: LABS[idx].startDev,
    attempts:0, hinted:false, revealed:false, score:{correct:0,help:0,total:0}, log:[] };
  const lab = LABS[idx];
  document.getElementById('labTitle').textContent = `${lab.code} — ${lab.title}`;
  document.getElementById('labSub').textContent = lab.sub;
  pushLog('sys', `--- Sessie gestart · doel: ${lab.devices.join(', ')} ---`);
  renderSidebar(); renderTopo(); renderTerminal(); renderTask(); renderScore();
}

function giveHint(){
  const step = curStep();
  state.hinted = true;
  showFeedback('hint', `<b>Hint:</b> je moet je in de ${MODE_LABEL[step.m]} bevinden.`);
}

function revealAnswer(){
  const step = curStep();
  state.revealed = true;
  const cmd = step.rgx ? "banner motd # Unauthorized access prohibited! #  (voorbeeld)" : step.c[0];
  document.getElementById('inMode').value = step.m;
  document.getElementById('inCmd').value = cmd;
  showFeedback('reveal', `<b>Antwoord:</b> modus = ${MODE_LABEL[step.m]}. Commando: <code>${cmd}</code>. Klik nogmaals op "Controleer" om verder te gaan.`);
}

function showFeedback(cls, html){
  const fb = document.getElementById('feedback');
  fb.className = `feedback show ${cls}`;
  fb.innerHTML = html;
}

function checkStep(){
  const step = curStep();
  const modeVal = document.getElementById('inMode').value;
  const cmdVal = document.getElementById('inCmd').value;
  const modeInput = document.getElementById('inMode');
  const cmdInput = document.getElementById('inCmd');

  const modeOk = classifyMode(modeVal) === step.m;
  let cmdOk = false;
  if(step.rgx){ cmdOk = step.rgx.test(norm(cmdVal)); }
  else { cmdOk = step.c.some(acc => norm(acc) === norm(cmdVal)); }

  modeInput.classList.toggle('err', !modeOk);
  modeInput.classList.toggle('ok', modeOk);
  cmdInput.classList.toggle('err', !cmdOk);
  cmdInput.classList.toggle('ok', cmdOk);

  if(modeOk && cmdOk){
    if(step.host) state.host = step.host;
    if(step.dev) state.dev = step.dev;
    const rm = step.rm || step.m;
    const promptTxt = promptFor(state.dev||state.host, step.m);
    pushLog('cmd', `<span class="prompt">${promptTxt}</span> ${cmdVal.trim()}`);
    if(step.out) step.out.forEach(l=> pushLog('out', l));
    if(step.note) pushLog('note', step.note);

    state.score.total++;
    if(state.hinted || state.revealed) state.score.help++; else state.score.correct++;

    state.stepIdx++;
    state.attempts=0; state.hinted=false; state.revealed=false;
    renderTerminal(); renderTask(); renderScore(); renderTopo(); renderSidebar();
    return;
  }

  state.attempts++;
  if(!modeOk && !cmdOk){
    showFeedback('bad', `Zowel de modus als het commando kloppen nog niet. Denk na: in welke modus moet je zijn om dit uit te voeren?`);
  } else if(!modeOk){
    showFeedback('bad', `Het commando klopt, maar de modus niet. % Invalid input detected — controleer in welke modus dit commando thuishoort.`);
  } else {
    showFeedback('bad', `De modus klopt. Het commando is echter niet (helemaal) correct — let op exacte syntax en toegestane afkortingen.`);
  }
  if(state.attempts >= 3){
    document.getElementById('revealBtn').style.display='inline-block';
  }
}

/* ============== INIT ============== */
loadLab(0);