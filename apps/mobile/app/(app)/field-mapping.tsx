import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Pencil, Trash2, LocateFixed } from 'lucide-react-native';
import MapView, { Polygon, Marker, Polyline } from 'react-native-maps';
import { useTheme } from '../../src/theme';
import { useAuth } from '../../src/hooks/useAuth';
import { useLocationStore } from '../../src/store/location.store';
import { Header } from '../../src/components/ui/Header';
import { Button } from '../../src/components/ui/Button';
import { Card, CardContent } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { getFields, getCrops, addField, updateField, deleteField } from '../../src/services/firestore';
import type { Field, Crop } from '../../src/types';

// ── GEODESIC & GEOMETRY MATH HELPERS ───────────────────────────
function getDistance(c1: { latitude: number; longitude: number }, c2: { latitude: number; longitude: number }): number {
  const R = 6371e3;
  const rad = Math.PI / 180;
  const lat1 = c1.latitude * rad;
  const lat2 = c2.latitude * rad;
  const dLat = (c2.latitude - c1.latitude) * rad;
  const dLng = (c2.longitude - c1.longitude) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function calculatePerimeter(coords: Array<{ latitude: number; longitude: number }>): number {
  if (coords.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < coords.length; i++) {
    total += getDistance(coords[i]!, coords[(i + 1) % coords.length]!);
  }
  return total;
}

function calculateCentroid(coords: Array<{ latitude: number; longitude: number }>): { latitude: number; longitude: number } {
  if (coords.length === 0) return { latitude: 20.5937, longitude: 78.9629 };
  const sumLat = coords.reduce((sum, c) => sum + c.latitude, 0);
  const sumLng = coords.reduce((sum, c) => sum + c.longitude, 0);
  return { latitude: sumLat / coords.length, longitude: sumLng / coords.length };
}

function calculateArea(coords: Array<{ latitude: number; longitude: number }>): number {
  if (coords.length < 3) return 0;
  const centroid = calculateCentroid(coords);
  const rad = Math.PI / 180;
  const cosLat = Math.cos(centroid.latitude * rad);
  const x = coords.map((c) => c.longitude * 111320 * cosLat);
  const y = coords.map((c) => c.latitude * 110540);
  let area = 0;
  for (let i = 0; i < coords.length; i++) {
    const next = (i + 1) % coords.length;
    area += x[i]! * y[next]! - x[next]! * y[i]!;
  }
  return Math.abs(area) * 0.5 * 0.000247105;
}

// ── DATA AND FORM HOOKS ────────────────────────────────────────
function useFieldMappingData(userId: string | undefined) {
  const [fields, setFields] = useState<Field[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }
    try {
      const [fieldData, cropData] = await Promise.all([getFields(userId), getCrops(userId)]);
      const normalizedFields = fieldData.map(f => {
        const coords = (f.coordinates || []).map((c: any) => {
          let latitude = 0;
          let longitude = 0;
          if (c) {
            if (typeof c.latitude === 'number') latitude = c.latitude;
            else if (typeof c.lat === 'number') latitude = c.lat;
            
            if (typeof c.longitude === 'number') longitude = c.longitude;
            else if (typeof c.lng === 'number') longitude = c.lng;
          }
          return { latitude, longitude };
        }).filter(c => c.latitude !== 0 || c.longitude !== 0);

        let centroid = { latitude: 20.5937, longitude: 78.9629 };
        if (f.centroid) {
          const centroidVal = f.centroid as any;
          const lat = typeof centroidVal.latitude === 'number' ? centroidVal.latitude : typeof centroidVal.lat === 'number' ? centroidVal.lat : null;
          const lng = typeof centroidVal.longitude === 'number' ? centroidVal.longitude : typeof centroidVal.lng === 'number' ? centroidVal.lng : null;
          if (lat !== null && lng !== null) {
            centroid = { latitude: lat, longitude: lng };
          }
        } else if (coords.length > 0) {
          const sumLat = coords.reduce((sum, c) => sum + c.latitude, 0);
          const sumLng = coords.reduce((sum, c) => sum + c.longitude, 0);
          centroid = { latitude: sumLat / coords.length, longitude: sumLng / coords.length };
        }

        return {
          ...f,
          coordinates: coords,
          centroid,
        };
      });
      setFields(normalizedFields);
      setCrops(cropData);
    } catch {
      Alert.alert('Error', 'Failed to load fields and crops.');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => { load(); }, [load]);
  return { fields, crops, isLoading, refetch: load, setFields };
}

function useFieldForm(userId: string | undefined, onSaved: () => void) {
  const [fieldName, setFieldName] = useState('');
  const [surveyNumber, setSurveyNumber] = useState('');
  const [village, setVillage] = useState('');
  const [cropId, setCropId] = useState<string | null>(null);
  const [coordinates, setCoordinates] = useState<Array<{ latitude: number; longitude: number }>>([]);
  const [isSaving, setIsSaving] = useState(false);

  const saveFieldRecord = async (fieldId: string | null, crops: Crop[]) => {
    const trimmedName = fieldName.trim();
    const trimmedSurvey = surveyNumber.trim();
    const trimmedVillage = village.trim();
    if (!userId || !trimmedName || !trimmedSurvey || !trimmedVillage || coordinates.length < 3) {
      Alert.alert('Error', 'Fill all details & draw at least 3 vertices on the map.');
      return;
    }
    setIsSaving(true);
    try {
      const selectedCrop = crops.find((c) => c.id === cropId);
      const data = {
        fieldName: trimmedName,
        surveyNumber: trimmedSurvey,
        village: trimmedVillage,
        area: calculateArea(coordinates), perimeter: calculatePerimeter(coordinates),
        coordinates, centroid: calculateCentroid(coordinates),
        cropId: selectedCrop?.id ?? null, cropName: selectedCrop?.name ?? null,
      };
      if (fieldId) await updateField(userId, fieldId, data);
      else await addField(userId, data);
      onSaved();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save field.');
    } finally {
      setIsSaving(false);
    }
  };

  return { fieldName, setFieldName, surveyNumber, setSurveyNumber, village, setVillage, cropId, setCropId, coordinates, setCoordinates, isSaving, saveFieldRecord };
}

// ── COMPONENT STATES AND CHILD RENDERS ─────────────────────────
function useFieldScreenState(user: any, setFields: any, form: any, onChanged?: () => void) {
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);

  const startAdd = () => {
    form.setFieldName(''); form.setSurveyNumber(''); form.setVillage(''); form.setCropId(null); form.setCoordinates([]);
    setIsDrawing(true); setEditingFieldId(null);
  };

  const startEdit = (field: Field) => {
    form.setFieldName(field.fieldName); form.setSurveyNumber(field.surveyNumber);
    form.setVillage(field.village); form.setCropId(field.cropId ?? null);
    form.setCoordinates(field.coordinates); setIsDrawing(true); setEditingFieldId(field.id);
  };

  const handleDelete = (fieldId: string) => {
    if (!user) return;
    Alert.alert('Confirm Delete', 'Delete this field?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await deleteField(user.uid, fieldId);
            setFields((prev: any) => prev.filter((f: any) => f.id !== fieldId));
            onChanged?.();
          } catch {
            Alert.alert('Error', 'Failed to delete field.');
          }
        },
      },
    ]);
  };

  const handleMapPress = (e: any) => {
    Keyboard.dismiss();
    if (isDrawing) {
      const { latitude, longitude } = e.nativeEvent.coordinate;
      form.setCoordinates((prev: any) => [...prev, { latitude, longitude }]);
    }
  };

  return { selectedFieldId, setSelectedFieldId, isDrawing, setIsDrawing, editingFieldId, setEditingFieldId, startAdd, startEdit, handleDelete, handleMapPress };
}

function FormFields({ name, setName, survey, setSurvey, village, setVillage, crops, cropId, setCropId }: any) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ gap: spacing[2] }}>
      <Input label="Field Name" placeholder="e.g. North Field" value={name} onChangeText={setName} />
      <Input label="Survey Number" placeholder="e.g. 123/4" value={survey} onChangeText={setSurvey} />
      <Input label="Village" placeholder="e.g. Rampur" value={village} onChangeText={setVillage} />
      <Text style={{ fontSize: 13, fontWeight: '500', color: colors.foreground, marginTop: 4 }}>Crop (Optional)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing[2], paddingVertical: 4 }}>
        <TouchableOpacity onPress={() => setCropId(null)} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: !cropId ? colors.primary : colors.border, backgroundColor: !cropId ? colors.primary : 'transparent' }}>
          <Text style={{ color: !cropId ? colors.background : colors.foreground, fontSize: 12, fontWeight: '600' }}>None</Text>
        </TouchableOpacity>
        {crops.map((c: Crop) => (
          <TouchableOpacity key={c.id} onPress={() => setCropId(c.id)} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: cropId === c.id ? colors.primary : colors.border, backgroundColor: cropId === c.id ? colors.primary : 'transparent' }}>
            <Text style={{ color: cropId === c.id ? colors.background : colors.foreground, fontSize: 12, fontWeight: '600' }}>{c.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

function FieldItem({ field, isSelected, onPress, onEdit, onDelete }: any) {
  const { colors, spacing, colorScheme } = useTheme();
  const isLight = colorScheme === 'light';
  
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={{ marginBottom: spacing[2] }}>
      <Card style={{ 
        backgroundColor: isLight ? 'rgba(255, 255, 255, 0.85)' : 'rgba(28, 28, 30, 0.85)', 
        borderColor: isSelected ? colors.primary : colors.border,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isLight ? 0.08 : 0.2,
        shadowRadius: 8,
        elevation: 3,
      }}>
        <CardContent style={{ padding: spacing[3], flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.foreground }}>{field.fieldName}</Text>
            <Text style={{ fontSize: 11, color: colors.mutedForeground }}>Survey: {field.surveyNumber} ({field.village})</Text>
            <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>{field.area.toFixed(2)} ac / {field.perimeter.toFixed(1)} m</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing[1] }}>
            <TouchableOpacity activeOpacity={0.6} onPress={onEdit} style={{ padding: 6, backgroundColor: `${colors.primary}15`, borderRadius: 8 }}><Pencil size={14} color={colors.primary} /></TouchableOpacity>
            <TouchableOpacity activeOpacity={0.6} onPress={onDelete} style={{ padding: 6, backgroundColor: `${colors.destructive}15`, borderRadius: 8 }}><Trash2 size={14} color={colors.destructive} /></TouchableOpacity>
          </View>
        </CardContent>
      </Card>
    </TouchableOpacity>
  );
}

// ── MAIN FIELD MAPPING SCREEN ──────────────────────────────────
export default function FieldMappingScreen() {
  const { colors, spacing } = useTheme();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const gpsLocation = useLocationStore((s) => s.location);
  const fetchGpsLocation = useLocationStore((s) => s.fetchLocation);
  const mapRef = useRef<MapView | null>(null);
  const { fields, crops, isLoading, refetch, setFields } = useFieldMappingData(user?.uid);
  const invalidateFieldQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['farmer-context'] });
    queryClient.invalidateQueries({ queryKey: ['fields-list'] });
  }, [queryClient]);
  const form = useFieldForm(user?.uid, () => {
    screen.setIsDrawing(false); screen.setEditingFieldId(null); refetch();
    invalidateFieldQueries();
  });
  const screen = useFieldScreenState(user, setFields, form, invalidateFieldQueries);
  const selectedField = fields.find((f) => f.id === screen.selectedFieldId);
  const centerCoord =
    selectedField?.centroid ??
    fields[0]?.centroid ??
    gpsLocation ??
    { latitude: 20.5937, longitude: 78.9629 };

  useEffect(() => {
    if (!gpsLocation) {
      fetchGpsLocation();
    }
  }, [gpsLocation, fetchGpsLocation]);

  useEffect(() => {
    if ((fields.length > 0 || gpsLocation) && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: centerCoord.latitude,
          longitude: centerCoord.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        400
      );
    }
  }, [centerCoord.latitude, centerCoord.longitude, fields.length, gpsLocation]);

  const handleCenterOnUser = async () => {
    await fetchGpsLocation(true);
    const latest = useLocationStore.getState().location;
    if (latest && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: latest.latitude,
          longitude: latest.longitude,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        },
        400
      );
    } else {
      Alert.alert('Location Unavailable', 'Enable GPS permissions to center the map on your farm.');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <Header title="Field Mapping" subtitle="Draw and measure your field boundaries" />
      <View style={{ flex: 1 }}>
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          initialRegion={{ latitude: centerCoord.latitude, longitude: centerCoord.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
          mapType="hybrid"
          showsUserLocation
          showsMyLocationButton={false}
          onPress={screen.handleMapPress}
        >
          {!screen.isDrawing && fields.filter(f => f.coordinates.length >= 3).map((f) => (
            <Polygon key={f.id} coordinates={f.coordinates} strokeColor={screen.selectedFieldId === f.id ? colors.primary : '#ffffff'} strokeWidth={2} fillColor={screen.selectedFieldId === f.id ? `${colors.primary}50` : 'rgba(255,255,255,0.2)'} tappable onPress={() => screen.setSelectedFieldId(f.id)} />
          ))}
          {screen.isDrawing && form.coordinates.length >= 3 && (
            <Polygon coordinates={form.coordinates} strokeColor={colors.primary} strokeWidth={2} fillColor={`${colors.primary}30`} />
          )}
          {screen.isDrawing && form.coordinates.length === 2 && (
            <Polyline coordinates={form.coordinates} strokeColor={colors.primary} strokeWidth={2} />
          )}
          {screen.isDrawing && form.coordinates.map((coord, idx) => (
            <Marker key={idx} coordinate={coord} onPress={() => form.setCoordinates((prev) => prev.filter((_, i) => i !== idx))} />
          ))}
        </MapView>
        <TouchableOpacity
          onPress={handleCenterOnUser}
          activeOpacity={0.85}
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 22,
            width: 44,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 4,
          }}
        >
          <LocateFixed size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, maxHeight: '45%', backgroundColor: colors.card, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: spacing[3], borderTopWidth: 1, borderColor: colors.border }}>
          {screen.isDrawing ? (
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={{ fontSize: 15, fontWeight: '700', color: colors.foreground, marginBottom: 4 }}>{screen.editingFieldId ? 'Edit Boundary' : 'Draw Boundary'} ({form.coordinates.length} pins)</Text>
              <Text style={{ fontSize: 11, color: colors.mutedForeground, marginBottom: 8 }}>Tap the map above to drop pins (3+ required); tap a pin to remove it.</Text>
              <FormFields name={form.fieldName} setName={form.setFieldName} survey={form.surveyNumber} setSurvey={form.setSurveyNumber} village={form.village} setVillage={form.setVillage} crops={crops} cropId={form.cropId} setCropId={form.setCropId} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
                <Text style={{ fontSize: 12, color: colors.mutedForeground }}>Area: <Text style={{ color: colors.primary, fontWeight: '600' }}>{calculateArea(form.coordinates).toFixed(2)} ac</Text></Text>
                <Text style={{ fontSize: 12, color: colors.mutedForeground }}>Perimeter: <Text style={{ color: colors.primary, fontWeight: '600' }}>{calculatePerimeter(form.coordinates).toFixed(1)} m</Text></Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                <Button label="Undo" variant="outline" style={{ flex: 1 }} onPress={() => form.setCoordinates((prev) => prev.slice(0, -1))} disabled={form.isSaving || form.coordinates.length === 0} />
                <Button label="Clear" variant="outline" style={{ flex: 1 }} onPress={() => form.setCoordinates([])} disabled={form.isSaving} />
                <Button label="Cancel" variant="outline" style={{ flex: 1 }} onPress={() => screen.setIsDrawing(false)} disabled={form.isSaving} />
                <Button label="Save" variant="default" style={{ flex: 1 }} onPress={() => form.saveFieldRecord(screen.editingFieldId, crops)} disabled={form.isSaving} />
              </View>
            </ScrollView>
          ) : (
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: colors.foreground }}>My Fields</Text>
                <TouchableOpacity onPress={screen.startAdd} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 6 }}><Plus size={14} color={colors.background} /><Text style={{ fontSize: 12, color: colors.background, fontWeight: '600' }}>Add Field</Text></TouchableOpacity>
              </View>
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : fields.length === 0 ? (
                <Text style={{ color: colors.mutedForeground, fontSize: 12, textAlign: 'center', marginVertical: 12 }}>No fields mapped yet.</Text>
              ) : (
                <ScrollView contentContainerStyle={{ paddingBottom: 16 }}>
                  {fields.map((f) => (
                    <FieldItem key={f.id} field={f} isSelected={screen.selectedFieldId === f.id} onPress={() => screen.setSelectedFieldId(f.id)} onEdit={() => screen.startEdit(f)} onDelete={() => screen.handleDelete(f.id)} />
                  ))}
                </ScrollView>
              )}
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
