<script setup>

import { ref, computed } from 'vue';

import {
  AZURE_SMALLEST_MASK,
  allocatedAddresses,
  azureUsableCount,
  azureUsableRange,
  cidrBounds,
  cidrSize,
  formatCidr,
  hasCidr,
  networkAddress,
  subnetIssues,
  virtualNetworkIssues,
} from '@/assets/js/vnet-table';
import { decimalToDotted } from '@/assets/js/ip';

// Rows hold only plain values. PrimeVue's cell editor edits a shallow copy of
// the row, so primitive fields keep unsaved and cancelled edits off the row.

let nextId = 1;

const virtualNetworks = ref([]);
const subnets = ref([]);

const addVirtualNetwork = () => {
  const vnet = { id: nextId++, name: '', ipAddress: '', mask: '' };
  virtualNetworks.value.push(vnet);
  return vnet;
}

const addSubnet = () => {
  // New subnets go in the most recently added virtual network.
  const lastVnet = virtualNetworks.value[virtualNetworks.value.length - 1];
  subnets.value.push({ id: nextId++, vnetId: lastVnet ? lastVnet.id : null, name: '', ipAddress: '', mask: '' });
}

const deleteVirtualNetwork = (vnet) => {
  virtualNetworks.value = virtualNetworks.value.filter(row => row.id !== vnet.id);
  // Keep the subnets so nothing typed is lost; they show "No virtual network".
  subnets.value.forEach(subnet => {
    if (subnet.vnetId === vnet.id) subnet.vnetId = null;
  });
}

const deleteSubnet = (subnet) => {
  subnets.value = subnets.value.filter(row => row.id !== subnet.id);
}

addVirtualNetwork();
addSubnet();

// Derived values

const vnetIssues = computed(() => virtualNetworkIssues(virtualNetworks.value));
const subnetIssuesById = computed(() => subnetIssues(subnets.value, virtualNetworks.value));

const vnetOptions = computed(() => virtualNetworks.value.map(vnet => ({
  id: vnet.id,
  label: vnetLabel(vnet),
})));

const vnetLabel = (vnet) => vnet.name || formatCidr(vnet) || 'Unnamed VNet';

const vnetName = (vnetId) => {
  const vnet = virtualNetworks.value.find(row => row.id === vnetId);
  return vnet ? vnetLabel(vnet) : '';
}

const range = (row) => {
  if (!hasCidr(row)) return '';
  const { start, end } = cidrBounds(row);
  return `${decimalToDotted(start)} - ${decimalToDotted(end)}`;
}

const azureRange = (subnet) => {
  if (!hasCidr(subnet)) return '';
  const { start, end } = azureUsableRange(subnet);
  return `${start} - ${end}`;
}

const allocation = (vnet) => {
  if (!hasCidr(vnet)) return '';
  const used = allocatedAddresses(vnet, subnets.value);
  const size = cidrSize(vnet.mask);
  const percent = Math.round((used / size) * 1000) / 10;
  return `${used.toLocaleString()} / ${size.toLocaleString()} (${percent}%)`;
}

// Editing

const onCellEditComplete = (event) => {
  const { data, newData, field } = event;

  switch (field) {
    case 'name':
      data.name = newData.name.trim();
      break;

    case 'vnetId':
      data.vnetId = newData.vnetId;
      break;

    case 'cidr': {
      const empty = !newData.ipAddress && !newData.mask;
      if (empty) {
        data.ipAddress = '';
        data.mask = '';
        break;
      }
      if (!hasCidr(newData)) {
        // Keep the editor open until the CIDR is valid (or Escape cancels).
        event.preventDefault();
        break;
      }
      // 10.0.0.5/24 means the block 10.0.0.0/24, so store it that way.
      data.ipAddress = networkAddress(newData.ipAddress, newData.mask);
      data.mask = newData.mask;
      break;
    }
  }
}

const tablePassThrough = {
  table: { style: 'min-width: 50rem' },
  column: {
    bodycell: ({ state }) => ({
      class: [{ '!py-0': state['d_editing'] }]
    })
  }
};

</script>

<template>

  <div class="flex flex-col gap-5">

    <DataTable :value="virtualNetworks" dataKey="id" editMode="cell" @cell-edit-complete="onCellEditComplete"
      :pt="tablePassThrough">

      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xl font-bold">Virtual Networks</span>
          <Button icon="pi pi-plus" rounded raised aria-label="Add virtual network" @click="addVirtualNetwork" />
        </div>
      </template>

      <template #empty>No virtual networks. Use + to add one.</template>

      <Column field="name" header="Name" style="width: 20%">
        <template #body="{ data }">
          <span v-if="data.name">{{ data.name }}</span>
          <span v-else class="text-surface-400">Click to name</span>
        </template>
        <template #editor="{ data }">
          <InputText v-model="data.name" autofocus fluid />
        </template>
      </Column>

      <Column field="cidr" header="CIDR" style="width: 20%">
        <template #body="{ data }">
          <span v-if="hasCidr(data)">{{ formatCidr(data) }}</span>
          <span v-else class="text-surface-400">Click to set</span>
        </template>
        <template #editor="{ data }">
          <InputCidr v-model:ipAddress="data.ipAddress" v-model:mask="data.mask" :maxMask="AZURE_SMALLEST_MASK" />
        </template>
      </Column>

      <Column header="Range" style="width: 20%">
        <template #body="{ data }">{{ range(data) }}</template>
      </Column>

      <Column header="Allocated to Subnets" style="width: 20%">
        <template #body="{ data }">{{ allocation(data) }}</template>
      </Column>

      <Column header="Issues">
        <template #body="{ data }">
          <div v-for="issue in vnetIssues.get(data.id)" :key="issue" class="flex items-center gap-1 text-red-400">
            <i class="pi pi-exclamation-triangle"></i>{{ issue }}
          </div>
        </template>
      </Column>

      <Column style="width: 3rem">
        <template #body="{ data }">
          <Button icon="pi pi-trash" severity="danger" text rounded aria-label="Delete virtual network"
            @click="deleteVirtualNetwork(data)" />
        </template>
      </Column>

    </DataTable>

    <DataTable :value="subnets" dataKey="id" editMode="cell" @cell-edit-complete="onCellEditComplete"
      :pt="tablePassThrough">

      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xl font-bold">Subnets</span>
          <Button icon="pi pi-plus" rounded raised aria-label="Add subnet" @click="addSubnet" />
        </div>
      </template>

      <template #empty>No subnets. Use + to add one.</template>

      <Column field="vnetId" header="Virtual Network" style="width: 15%">
        <template #body="{ data }">
          <span v-if="vnetName(data.vnetId)">{{ vnetName(data.vnetId) }}</span>
          <span v-else class="text-surface-400">Click to choose</span>
        </template>
        <template #editor="{ data }">
          <Select v-model="data.vnetId" :options="vnetOptions" optionLabel="label" optionValue="id"
            placeholder="Virtual network" fluid />
        </template>
      </Column>

      <Column field="name" header="Name" style="width: 15%">
        <template #body="{ data }">
          <span v-if="data.name">{{ data.name }}</span>
          <span v-else class="text-surface-400">Click to name</span>
        </template>
        <template #editor="{ data }">
          <InputText v-model="data.name" autofocus fluid />
        </template>
      </Column>

      <Column field="cidr" header="CIDR" style="width: 15%">
        <template #body="{ data }">
          <span v-if="hasCidr(data)">{{ formatCidr(data) }}</span>
          <span v-else class="text-surface-400">Click to set</span>
        </template>
        <template #editor="{ data }">
          <InputCidr v-model:ipAddress="data.ipAddress" v-model:mask="data.mask" :maxMask="AZURE_SMALLEST_MASK" />
        </template>
      </Column>

      <Column header="Range" style="width: 15%">
        <template #body="{ data }">{{ range(data) }}</template>
      </Column>

      <Column header="Azure Range" style="width: 15%">
        <template #body="{ data }">{{ azureRange(data) }}</template>
      </Column>

      <Column header="Azure Count" style="width: 8%">
        <template #body="{ data }">{{ hasCidr(data) ? azureUsableCount(data).toLocaleString() : '' }}</template>
      </Column>

      <Column header="Issues">
        <template #body="{ data }">
          <div v-for="issue in subnetIssuesById.get(data.id)" :key="issue" class="flex items-center gap-1 text-red-400">
            <i class="pi pi-exclamation-triangle"></i>{{ issue }}
          </div>
        </template>
      </Column>

      <Column style="width: 3rem">
        <template #body="{ data }">
          <Button icon="pi pi-trash" severity="danger" text rounded aria-label="Delete subnet"
            @click="deleteSubnet(data)" />
        </template>
      </Column>

    </DataTable>

  </div>

</template>
