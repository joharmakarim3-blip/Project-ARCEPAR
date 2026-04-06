const $ = id => document.getElementById(id);
const formatRupiah = value => `Rp ${value.toLocaleString('id-ID')}`;
const calculateTotal = ({ nominal, bunga }) => nominal + (nominal * bunga) / 100;
let dataKeuangan = [];
let selectedPaymentId = null;

const panels = {
  add: $('addPanel'),
  payment: $('paymentPanel')
};

const showPanel = panel => {
  selectedPaymentId = panel === 'payment' ? selectedPaymentId : null;
  panels.add.classList.toggle('hidden', panel !== 'add');
  panels.payment.classList.toggle('hidden', panel !== 'payment');
  if (panel === 'add') $('formPembayaran').reset();
};

const openPaymentForm = id => {
  const data = dataKeuangan.find(item => item.id === id);
  if (!data) return;
  selectedPaymentId = id;
  const total = calculateTotal(data);
  const sisa = Math.max(total - (data.dibayar || 0), 0);
  $('paymentRecordName').innerText = data.nama;
  $('paymentRecordTotal').innerText = formatRupiah(total);
  $('paymentRecordDue').innerText = formatRupiah(sisa);
  $('inputPembayaran').value = '';
  $('paymentTitle').innerText = `Pembayaran ${data.tipe === 'AR' ? 'Piutang' : 'Hutang'}`;
  showPanel('payment');
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const initApp = () => {
  renderTable();
  showPanel('add');
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

const getInput = id => $(id).value.trim();

$('formKeuangan').addEventListener('submit', e => {
  e.preventDefault();
  const nama = getInput('inputNama');
  const nominal = Number(getInput('inputNominal'));
  const tanggal = getInput('inputTanggal');
  const bungaText = getInput('inputBunga');
  const deskripsi = getInput('inputDeskripsi');

  if (!nama || !nominal || !tanggal) {
    alert('Nama, Nominal, dan Jatuh Tempo wajib diisi.');
    return;
  }

  dataKeuangan.push({
    id: Math.floor(Math.random() * 10000000),
    dateCreated: new Date().toLocaleDateString('id-ID'),
    tipe: $('inputTipe').value,
    nama: capitalizeEachWord(nama),
    deskripsi: deskripsi || '-',
    nominal,
    tanggal,
    bunga: bungaText ? Number(bungaText.replace(/,/g, '.')) : 0,
    dibayar: 0,
    statusLunas: false
  });

  renderTable();
  $('formKeuangan').reset();
  $('inputBunga').value = '0';
});

$('formPembayaran').addEventListener('submit', e => {
  e.preventDefault();
  if (selectedPaymentId === null) return;

  const item = dataKeuangan.find(x => x.id === selectedPaymentId);
  if (!item) return;

  const pembayaran = Number(getInput('inputPembayaran')) || 0;
  const total = calculateTotal(item);
  item.dibayar = Math.min((item.dibayar || 0) + pembayaran, total);
  item.statusLunas = item.dibayar >= total;

  renderTable();
  showPanel('add');
});

$('cancelPayment').addEventListener('click', () => showPanel('add'));

function renderTable() {
  const body = document.getElementById('isiTabel');
  body.innerHTML = '';
  let totalAR = 0, totalAP = 0;
  if (dataKeuangan.length === 0) {
    body.innerHTML = `<tr><td colspan="12" style="text-align:center;color:#64748B;">Belum ada data</td></tr>`;
    updateBalance(0, 0);
    return;
  }

  dataKeuangan.forEach(item => {
    const bungaRp = (item.nominal * (item.bunga || 0)) / 100;
    const total = item.nominal + bungaRp;
    const dibayar = item.dibayar || 0;
    const sisa = Math.max(total - dibayar, 0);
    if (!item.statusLunas) {
      if (item.tipe === 'AR') totalAR += sisa;
      else totalAP += sisa;
    }
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="badge ${item.tipe === 'AR' ? 'ar' : 'ap'}">${item.tipe === 'AR' ? 'Piutang' : 'Hutang'}</span></td>
      <td>${item.nama}</td>
      <td>${item.dateCreated}</td>
      <td>${item.deskripsi}</td>
      <td><span class="angka-mono">Rp ${item.nominal.toLocaleString('id-ID')}</span></td>
      <td><span class="angka-mono">${item.bunga}%</span></td>
      <td class="angka-mono">${item.tanggal}</td>
      <td><span class="angka-mono">Rp ${total.toLocaleString('id-ID')}</span></td>
      <td><span class="angka-mono">Rp ${dibayar.toLocaleString('id-ID')}</span></td>
      <td><span class="angka-mono">Rp ${sisa.toLocaleString('id-ID')}</span></td>
      <td><span class="badge ${item.statusLunas ? 'lunas' : ''}">${item.statusLunas ? 'Lunas' : 'Belum Lunas'}</span></td>
      <td><div class="kolom-aksi">
        <button class="btn-aksi btn-edit" onclick="openPaymentForm(${item.id})" title="Bayar"><i class="fas fa-dollar-sign"></i></button>
        ${!item.statusLunas ? `<button class="btn-aksi btn-lunas" onclick="markPaid(${item.id})" title="Lunas"><i class="fas fa-check"></i></button>` : ''}
        <button class="btn-aksi btn-hapus" onclick="deleteData(${item.id})" title="Hapus"><i class="fas fa-trash"></i></button>
      </div></td>
    `;
    body.appendChild(tr);
  });
  updateBalance(totalAR, totalAP);
}

function updateBalance(ar, ap) {
  const net = ar - ap;
  document.getElementById('textPiutang').innerText = `Rp ${ar.toLocaleString('id-ID')}`;
  document.getElementById('textHutang').innerText = `Rp ${ap.toLocaleString('id-ID')}`;
  const nb = document.getElementById('netBalance');
  nb.innerText = `Rp ${net.toLocaleString('id-ID')}`;
  nb.style.color = '#3B82F6';
}

const markPaid = id => {
  const i = dataKeuangan.findIndex(x => x.id === id);
  if (i !== -1) {
    const item = dataKeuangan[i];
    const total = item.nominal + (item.nominal * (item.bunga || 0)) / 100;
    item.dibayar = total;
    item.statusLunas = true;
    renderTable();
  }
};
const deleteData = id => { if (confirm('Yakin hapus?')) { dataKeuangan = dataKeuangan.filter(x => x.id !== id); renderTable(); } };

const capitalizeEachWord = str => {
  return str.toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
};