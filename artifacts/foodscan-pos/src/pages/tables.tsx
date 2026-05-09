import { useState } from "react";
import { useListTables, useCreateTable, useUpdateTable, useDeleteTable } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Plus, Edit2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function Tables() {
  const { data: tables } = useListTables();
  const createTable = useCreateTable();
  const updateTable = useUpdateTable();
  const deleteTable = useDeleteTable();
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    capacity: "",
    status: "available"
  });

  const handleOpenModal = (table?: any) => {
    if (table) {
      setEditingTable(table);
      setFormData({
        name: table.name,
        capacity: table.capacity.toString(),
        status: table.status
      });
    } else {
      setEditingTable(null);
      setFormData({
        name: "",
        capacity: "4",
        status: "available"
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = () => {
    const payload = {
      name: formData.name,
      capacity: parseInt(formData.capacity),
      status: formData.status
    };

    if (editingTable) {
      updateTable.mutate({ id: editingTable.id, data: payload }, {
        onSuccess: () => {
          toast({ title: "Table updated" });
          setIsModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
        }
      });
    } else {
      createTable.mutate({ data: payload }, {
        onSuccess: () => {
          toast({ title: "Table created" });
          setIsModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
        }
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure?")) {
      deleteTable.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Table deleted" });
          queryClient.invalidateQueries({ queryKey: ["/api/tables"] });
        }
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Tables</h2>
        <Button onClick={() => handleOpenModal()} className="gap-2">
          <Plus className="w-4 h-4" /> Add Table
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {tables?.map(table => (
          <Card key={table.id} className={table.status === 'occupied' ? 'border-primary/50 bg-primary/5 relative group' : 'relative group'}>
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
              <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => handleOpenModal(table)}>
                <Edit2 className="w-3 h-3" />
              </Button>
              <Button size="icon" variant="destructive" className="h-8 w-8" onClick={() => handleDelete(table.id)}>
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
            <CardContent className="p-6 text-center space-y-2">
              <Users className={`w-8 h-8 mx-auto ${table.status === 'occupied' ? 'text-primary' : 'text-muted-foreground'}`} />
              <div className="font-bold text-lg">{table.name}</div>
              <div className="text-sm text-muted-foreground">Capacity: {table.capacity}</div>
              <div className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize border ${table.status === 'occupied' ? 'bg-primary text-white border-primary' : ''}`}>
                {table.status}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTable ? "Edit Table" : "Add Table"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Table 1" />
            </div>
            <div className="space-y-2">
              <Label>Capacity</Label>
              <Input type="number" value={formData.capacity} onChange={e => setFormData({ ...formData, capacity: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <select 
                className="w-full h-10 px-3 py-2 border rounded-md"
                value={formData.status} 
                onChange={e => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
              </select>
            </div>
            <Button className="w-full" onClick={handleSave}>Save Table</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
