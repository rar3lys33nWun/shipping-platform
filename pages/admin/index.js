import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';

const STATUS_OPTIONS = [
  ['label_created', 'Label Created'],
  ['picked_up', 'Picked Up'],
  ['in_transit', 'In Transit'],
  ['out_for_delivery', 'Out for Delivery'],
  ['delivered', 'Delivered'],
  ['exception', 'Exception'],
  ['returned', 'Returned to Sender'],
];

export default function AdminDashboard() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [senderName, setSenderName] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [initialLocation, setInitialLocation] = useState('');
  const [initialDateTime, setInitialDateTime] = useState('');
  const [initialFile, setInitialFile] = useState(null);
  const [uploadingCreate, setUploadingCreate] = useState(false);
  const [createMsg, setCreateMsg] = useState('');

  const [updateTrackingNum, setUpdateTrackingNum] = useState('');
  const [newStatus, setNewStatus] = useState('in_transit');
  const [locationCityState, setLocationCityState] = useState('');
  const [description, setDescription] = useState('');
  const [customDateTime, setCustomDateTime] = useState('');
  const [updateFile, setUpdateFile] = useState(null);
  const [uploadingUpdate, setUploadingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const generateTrackingNumber = () => {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    return `SHP-${randomDigits}`;
  };

  const uploadMediaFile = async (file, trackingNumber) => {
    if (!file) return null;
    const fileExt = file.name.split('.').pop();
    const fileName = `${trackingNumber}-${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('shipment-media')
      .upload(fileName, file);

    if (uploadError) throw new Error(`Media upload failed: ${uploadError.message}`);

    const { data } = supabase.storage
      .from('shipment-media')
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const handleCreateShipment = async (e) => {
    e.preventDefault();
    setCreateMsg('');
    setUploadingCreate(true);
    const trackingNumber = generateTrackingNumber();

    try {
      const mediaUrl = await uploadMediaFile(initialFile, trackingNumber);

      const shipmentPayload = {
        tracking_number: trackingNumber,
        sender_name: senderName,
        recipient_name: recipientName,
        recipient_address: recipientAddress,
        weight_kg: parseFloat(weightKg),
        status: 'label_created',
        media_url: mediaUrl,
      };

      if (initialDateTime) {
        shipmentPayload.created_at = new Date(initialDateTime).toISOString();
      }

      const { data, error } = await supabase
        .from('shipments')
        .insert([shipmentPayload])
        .select()
        .single();

      if (error) throw new Error(error.message);

      const historyPayload = {
        shipment_id: data.id,
        location_city_state: initialLocation || 'Origin Facility',
        status_update: 'label_created',
        description: 'Shipping label created and shipment registered in system.',
        media_url: mediaUrl,
      };

      if (initialDateTime) {
        historyPayload.timestamp = new Date(initialDateTime).toISOString();
      }

      await supabase.from('tracking_history').insert([historyPayload]);

      setCreateMsg(`Success! Created shipment with Tracking Number: ${trackingNumber}`);
      setSenderName('');
      setRecipientName('');
      setRecipientAddress('');
      setWeightKg('');
      setInitialLocation('');
      setInitialDateTime('');
      setInitialFile(null);
      e.target.reset();
    } catch (err) {
      setCreateMsg(`Error: ${err.message}`);
    } finally {
      setUploadingCreate(false);
    }
  };

  const handleUpdateTracking = async (e) => {
    e.preventDefault();
    setUpdateMsg('');
    setUploadingUpdate(true);

    try {
      const cleanTracking = updateTrackingNum.trim().toUpperCase();

      const { data: shipment, error: findError } = await supabase
        .from('shipments')
        .select('id')
        .eq('tracking_number', cleanTracking)
        .single();

      if (findError || !shipment) throw new Error('Tracking number not found.');

      const mediaUrl = await uploadMediaFile(updateFile, cleanTracking);

      const { error: updateError } = await supabase
        .from('shipments')
        .update({ status: newStatus })
        .eq('id', shipment.id);

      if (updateError) throw new Error(`Error updating status: ${updateError.message}`);

      const historyPayload = {
        shipment_id: shipment.id,
        location_city_state: locationCityState,
        status_update: newStatus,
        description: description,
        media_url: mediaUrl,
      };

      if (customDateTime) {
        historyPayload.timestamp = new Date(customDateTime).toISOString();
      }

      const { error: historyError } = await supabase
        .from('tracking_history')
        .insert([historyPayload]);

      if (historyError) throw new Error(`Status updated, but failed to log history: ${historyError.message}`);

      setUpdateMsg(`Tracking updated for ${cleanTracking}!`);
      setUpdateTrackingNum('');
      setLocationCityState('');
      setDescription('');
      setCustomDateTime('');
      setUpdateFile(null);
      e.target.reset();
    } catch (err) {
      setUpdateMsg(`Error: ${err.message}`);
    } finally {
      setUploadingUpdate(false);
    }
  };

  if (authLoading) return <div className="card"><p>Checking admin session...</p></div>;

  if (!session) {
    return (
      <div className="card" style={{ maxWidth: '420px', margin: '2rem auto' }}>
        <h2>Admin Portal Login</h2>
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Admin Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" style={{ width: '100%' }}>Sign In</button>
        </form>
        {authError && <div className="error">{authError}</div>}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <span>Logged in as <strong>{session.user.email}</strong></span>
        <button onClick={handleLogout} style={{ backgroundColor: '#475569', padding: '0.5rem 1rem' }}>Sign Out</button>
      </div>

      <div className="card">
        <h2>Create New Shipment</h2>
        <form onSubmit={handleCreateShipment}>
          <div className="form-group">
            <label>Sender Name</label>
            <input value={senderName} onChange={(e) => setSenderName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Recipient Name</label>
            <input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Recipient Full Address</label>
            <textarea rows="2" value={recipientAddress} onChange={(e) => setRecipientAddress(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Weight (kg)</label>
            <input type="number" step="0.01" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Origin Hub (City, State)</label>
            <input placeholder="e.g., Lagos, LA" value={initialLocation} onChange={(e) => setInitialLocation(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Package Photo or Video Before Shipment (Optional)</label>
            <input type="file" accept="image/*,video/*" onChange={(e) => setInitialFile(e.target.files ? e.target.files[0] : null)} />
          </div>
          <div className="form-group">
            <label>Custom Date & Time (Optional)</label>
            <input type="datetime-local" value={initialDateTime} onChange={(e) => setInitialDateTime(e.target.value)} />
          </div>
          <button type="submit" disabled={uploadingCreate}>
            {uploadingCreate ? 'Uploading & Creating...' : 'Generate Label & Tracking ID'}
          </button>
        </form>
        {createMsg && <div className={createMsg.startsWith('Error') ? 'error' : 'success'}>{createMsg}</div>}
      </div>

      <div className="card">
        <h2>Post Tracking Update</h2>
        <form onSubmit={handleUpdateTracking}>
          <div className="form-group">
            <label>Tracking Number</label>

            <input placeholder="e.g., SHP-849201" value={updateTrackingNum} onChange={(e) => setUpdateTrackingNum(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>New Status</label>
            <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
              {STATUS_OPTIONS.map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Current Location (City, State)</label>
            <input placeholder="e.g., Abuja, FC" value={locationCityState} onChange={(e) => setLocationCityState(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Scan Description</label>
            <input placeholder="e.g., Delivered to recipient at front gate" value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Proof Photo or Video (Optional)</label>
            <input type="file" accept="image/*,video/*" onChange={(e) => setUpdateFile(e.target.files ? e.target.files[0] : null)} />
          </div>
          <div className="form-group">
            <label>Custom Date & Time (Optional)</label>
            <input type="datetime-local" value={customDateTime} onChange={(e) => setCustomDateTime(e.target.value)} />
          </div>
          <button type="submit" disabled={uploadingUpdate}>
            {uploadingUpdate ? 'Uploading & Updating...' : 'Update Shipment'}
          </button>
        </form>
        {updateMsg && <div className={updateMsg.startsWith('Error') ? 'error' : 'success'}>{updateMsg}</div>}
      </div>
    </div>
  );
}
