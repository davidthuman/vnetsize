<script setup>

import { ref, computed } from 'vue';

import { cidrToRange2, dottedToDecimal, decimalToDotted } from '@/assets/js/ip';

// Virtual Networks

const virtualNetworks = ref([]);

const addVirtualNetwork = (event) => {
  virtualNetworks.value.push({
    name: 'First',
    cidr: '10.0.0.0/24'
  })
}

// Subnets

const Subnet = class {
  constructor(name, virtualNetwork, cidr) {
    this.name = name;
    this.virtualNetwork = virtualNetwork;
    this.cidr = cidr;
  }
}

const subnets = ref([]);

const subnetColumns = ref([
  { field: 'name', header: 'Name' },
  { field: 'cidr', header: 'CIDR' },
  { field: 'range', header: 'Range' },
  { field: 'rangeAzure', header: 'Azure Range' },
  { field: 'countAzure', header: 'Azure Count' },
])

const addSubnet = (event) => {

  const name = ref('');
  const cidr = ref({
    ipAddress: '',
    mask: '',
  });
  const range = computed(() => {
    if (cidr.value.ipAddress && cidr.value.mask) {
      return cidrToRange2(cidr.value.ipAddress, cidr.value.mask)
    } else {
      return {
        start: '',
        end: '',
      }
    }
  })
  const rangeAzure = computed(() => {
    if (cidr.value.ipAddress && cidr.value.mask) {
      const { start, end } = cidrToRange2(cidr.value.ipAddress, cidr.value.mask);
      return {
        start: decimalToDotted(dottedToDecimal(start) + 4),
        end: decimalToDotted(dottedToDecimal(end) - 1),
      }
    } else {
      return {
        start: '',
        end: '',
      }
    }
  })
  const countAzure = computed(() => {
    if (cidr.value.ipAddress && cidr.value.mask) {
      const { start, end } = cidrToRange2(cidr.value.ipAddress, cidr.value.mask);
      return (dottedToDecimal(end) - 1) - (dottedToDecimal(start) + 4);
    } else {
      return 0
    }
  })

  subnets.value.push({
    name: name,
    cidr: cidr,
    range: range,
    rangeAzure: rangeAzure,
    countAzure: countAzure,
  })
}

addSubnet(null);


const subnetCidrEditInvalid = ref(false);

const onCellEditCompleteSubnet = (event) => {
  let { data, newValue, field } = event;

  switch (field) {
    case 'name':
    case 'cidr':
      if (!subnetCidrEditInvalid.value) data[field] = newValue;
      else event.preventDefault();
      break;

    default:
      data[field] = newValuel
      break;
      if (newValue.trim().length > 0) data[field] = newValue;
      else event.preventDefault();
      break;
  }

}

</script>

<template>

  <div class="card">

    <DataTable :value="virtualNetworks" tableStyle="min-width: 50rem">

      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xl font-bold">Virtual Networks</span>
          <Button icon="pi pi-plus" rounded raised @click="addVirtualNetwork" />
        </div>
      </template>

      <Column field="name" header="Name"></Column>
      <Column field="cidr" header="CIDR"></Column>


    </DataTable>

    <DataTable :value="subnets" editMode="cell" @cell-edit-complete="onCellEditCompleteSubnet" :pt="{
      table: { style: 'min-width: 50rem' },
      column: {
        bodycell: ({ state }) => ({
          class: [{ '!py-0': state['d_editing'] }]
        })
      }
    }">

      <template #header>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xl font-bold">Subnets</span>
          <Button icon="pi pi-plus" rounded raised @click="addSubnet" />
        </div>
      </template>

      <Column key="name" field="name" header="Name" style="width: 20%">
        <template #body="{ data, field }">
          {{ data[field] }}
        </template>
        <template #editor="{ data, field }">
            <InputText v-model="data[field]" autofocus fluid />
        </template>
      </Column>

      <Column key="cidr" field="cidr" header="CIDR" style="width: 20%">
        <template #body="{ data, field }">
          {{ data[field].ipAddress + data[field].mask }}
        </template>
        <template #editor="{ data, field }">
            <InputCidr v-model:ipAddress="data[field].ipAddress" v-model:mask="data[field].mask"
              @update:invalid="$event => subnetCidrEditInvalid = $event" />
        </template>
      </Column>

      <Column key="range" field="range" header="Range" style="width: 20%">
        <template #body="{ data, field }">
          {{ data[field].start }} - {{ data[field].end }}
        </template>
      </Column>

      <Column key="rangeAzure" field="rangeAzure" header="Azure Range" style="width: 20%">
        <template #body="{ data, field }">
          {{ data[field].start }} - {{ data[field].end }}
        </template>
      </Column>

      <Column key="countAzure" field="countAzure" header="Azure Count" style="width: 15%">
        <template #body="{ data, field }">
          {{ data[field] }}
        </template>
      </Column>


    </DataTable>

  </div>

</template>